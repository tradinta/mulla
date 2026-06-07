const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const app = express();
const port = 4000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public"));

// In-memory casino user balances and game logs
const userBalances = {};
const gameLogs = [];
const pendingDeposits = {}; // sessionId -> { username, amount, currency }

// API Key Storage (auto-populated on startup or manually configured)
let API_KEYS = {
  publicKey: "",
  secretKey: "",
  merchantUsername: ""
};

// Auto-discover merchant API keys from Mulla server on startup/on-demand
async function discoverMerchantKeys() {
  try {
    const response = await fetch("http://localhost:3000/api/checkout/discover-keys");
    if (response.ok) {
      const data = await response.json();
      API_KEYS.publicKey = data.publicKey;
      API_KEYS.secretKey = data.secretKey;
      API_KEYS.merchantUsername = data.merchantUsername;
      console.log(`[Merchant Discover] Auto-loaded merchant @${data.merchantUsername}`);
      console.log(`[Merchant Discover] Pub Key: ${data.publicKey}`);
      console.log(`[Merchant Discover] Sec Key: ${data.secretKey.substring(0, 15)}...`);
    } else {
      const errData = await response.json().catch(() => ({}));
      console.log("[Merchant Discover] discovery response: " + (errData.error || response.statusText));
    }
  } catch (err) {
    console.error("[Merchant Discover] Failed to auto-discover keys from API:", err.message);
  }
}
discoverMerchantKeys();

// Helper to ensure keys are discovered on-demand if not loaded yet
async function ensureKeys() {
  if (!API_KEYS.secretKey) {
    await discoverMerchantKeys();
  }
  return !!API_KEYS.secretKey;
}

// Endpoint to get configuration and check if keys are configured
app.get("/api/config", async (req, res) => {
  await ensureKeys();
  res.json({
    keysConfigured: !!API_KEYS.secretKey,
    publicKey: API_KEYS.publicKey,
    merchantUsername: API_KEYS.merchantUsername
  });
});

// Endpoint to update keys manually from settings UI
app.post("/api/config", async (req, res) => {
  const { secretKey, publicKey } = req.body;
  if (!secretKey) {
    return res.status(400).json({ error: "Secret key is required" });
  }

  try {
    API_KEYS.secretKey = secretKey;
    API_KEYS.publicKey = publicKey || "";
    
    // Attempt to verify merchant profile username via discover-keys API
    const response = await fetch(`http://localhost:3000/api/checkout/discover-keys?secret_key=${encodeURIComponent(secretKey)}`);
    if (response.ok) {
      const data = await response.json();
      API_KEYS.merchantUsername = data.merchantUsername;
    }
    
    res.json({ success: true, merchantUsername: API_KEYS.merchantUsername });
  } catch (err) {
    res.json({ success: true, error: "Saved but failed to fetch username: " + err.message });
  }
});

// Get user state (balance and history)
app.get("/api/user-state", (req, res) => {
  const { username } = req.query;
  if (!username) return res.status(400).json({ error: "Username is required" });

  if (userBalances[username] === undefined) {
    userBalances[username] = 100.00; // Start every user with $100 play money
  }

  const history = gameLogs.filter(log => log.username === username).slice(0, 10);

  res.json({
    username,
    balance: userBalances[username],
    history
  });
});

// Shop purchase (direct Mulla checkout redirect session creation)
app.post("/api/buy-item", async (req, res) => {
  const { username, itemName, itemPrice, currency } = req.body;

  await ensureKeys();
  if (!API_KEYS.secretKey) {
    return res.status(400).json({ error: "Merchant API keys are not configured. Please open/login to the Business Suite on http://localhost:3001 first to generate keys, or configure them manually in Settings." });
  }

  try {
    const response = await fetch("http://localhost:3000/api/checkout/sessions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEYS.secretKey}`
      },
      body: JSON.stringify({
        amount: Number(itemPrice),
        currency: currency || "USD",
        product_name: itemName,
        product_description: `Purchased by @${username || "guest"} on Mulla Test Merchant Site.`,
        success_url: `http://localhost:4000/callback?status=success&username=${username}&item=${encodeURIComponent(itemName)}`,
        cancel_url: `http://localhost:4000/callback?status=cancel&username=${username}`
      })
    });

    const data = await response.json();
    if (response.ok && data.url) {
      res.json({ url: data.url, sessionId: data.id });
    } else {
      res.status(400).json({ error: data.error || "Failed to create checkout session" });
    }
  } catch (err) {
    res.status(500).json({ error: "Connection to Mulla Gateway failed: " + err.message });
  }
});

// Deposit funds to casino balance (creates Mulla checkout redirect session)
app.post("/api/deposit", async (req, res) => {
  const { username, amount, currency } = req.body;

  if (!username || !amount || Number(amount) <= 0) {
    return res.status(400).json({ error: "Invalid parameters" });
  }

  await ensureKeys();
  if (!API_KEYS.secretKey) {
    return res.status(400).json({ error: "Merchant API keys are not configured. Please open/login to the Business Suite on http://localhost:3001 first to generate keys, or configure them manually in Settings." });
  }

  try {
    const response = await fetch("http://localhost:3000/api/checkout/sessions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEYS.secretKey}`
      },
      body: JSON.stringify({
        amount: Number(amount),
        currency: currency || "USD",
        product_name: `Casino Chips Deposit`,
        product_description: `Deposit to casino balance for @${username}`,
        success_url: `http://localhost:4000/callback?status=success&username=${username}&deposit=true`,
        cancel_url: `http://localhost:4000/callback?status=cancel&username=${username}`
      })
    });

    const data = await response.json();
    if (response.ok && data.url) {
      // Keep track of the pending deposit
      pendingDeposits[data.id] = {
        username,
        amount: Number(amount),
        currency: currency || "USD"
      };
      res.json({ url: data.url });
    } else {
      res.status(400).json({ error: data.error || "Failed to create deposit session" });
    }
  } catch (err) {
    res.status(500).json({ error: "Connection to Mulla Gateway failed: " + err.message });
  }
});

// Callback endpoint redirect handler from Mulla checkout
app.get("/callback", async (req, res) => {
  const { session_id, status, username, deposit, item, reason } = req.query;

  await ensureKeys();

  if (!session_id) {
    return res.redirect(`/index.html?username=${username}&status=error&message=No+session+ID+received`);
  }

  // Handle cancelled checkout
  if (status !== "succeeded") {
    const failReason = reason || "user_canceled";
    return res.redirect(`/index.html?username=${username}&status=failed&reason=${failReason}`);
  }

  console.log(`[Callback Debug] session_id=${session_id}, status=${status}, username=${username}, deposit=${deposit}, item=${item}`);
  console.log(`[Callback Debug] Using API secret key: ${API_KEYS.secretKey ? API_KEYS.secretKey.substring(0, 15) + "..." : "NONE"}`);

  // Securely verify session state server-to-server with Mulla
  try {
    const verifyRes = await fetch(`http://localhost:3000/api/checkout/sessions/${session_id}`, {
      headers: {
        "Authorization": `Bearer ${API_KEYS.secretKey}`
      }
    });

    const verifyData = await verifyRes.json();
    console.log(`[Callback Debug] Verification Response Code: ${verifyRes.status}`);
    console.log(`[Callback Debug] Verification Data:`, verifyData);
    
    if (verifyRes.ok && verifyData.status === "succeeded") {
      // Payment is verified cryptographically!
      if (deposit === "true") {
        // Credit the casino chip balance
        const amount = verifyData.amount;
        if (userBalances[username] === undefined) {
          userBalances[username] = 100.00;
        }
        userBalances[username] += Number(amount);
        
        gameLogs.unshift({
          username,
          type: "Deposit",
          amount: Number(amount),
          detail: `Deposited via Mulla (TX: ${verifyData.transactionId.substring(0, 8)})`,
          timestamp: new Date().toISOString(),
          success: true
        });

        return res.redirect(`/index.html?username=${username}&status=deposit_success&amount=${amount}`);
      } else if (item) {
        // Credit an item purchase
        gameLogs.unshift({
          username,
          type: "Purchase",
          amount: verifyData.amount,
          detail: `Bought item "${item}" (TX: ${verifyData.transactionId.substring(0, 8)})`,
          timestamp: new Date().toISOString(),
          success: true
        });

        return res.redirect(`/index.html?username=${username}&status=purchase_success&item=${encodeURIComponent(item)}`);
      }
    } else {
      return res.redirect(`/index.html?username=${username}&status=failed&reason=payment_verification_failed`);
    }
  } catch (err) {
    return res.redirect(`/index.html?username=${username}&status=error&message=${encodeURIComponent(err.message)}`);
  }
});

// Casino Gambling Game (Roll High/Low or Casino Spin)
app.post("/api/gamble", (req, res) => {
  const { username, betAmount, selection } = req.body;

  if (!username || !betAmount || Number(betAmount) <= 0) {
    return res.status(400).json({ error: "Invalid parameters" });
  }

  const bet = Number(betAmount);
  if (userBalances[username] === undefined) {
    userBalances[username] = 100.00;
  }

  if (userBalances[username] < bet) {
    return res.status(400).json({ error: "Insufficient casino chip balance" });
  }

  // Roll a dice (1 to 100)
  const roll = Math.floor(Math.random() * 100) + 1;
  const isHigh = roll > 50;
  const didWin = (selection === "high" && isHigh) || (selection === "low" && !isHigh);

  let winnings = 0;
  if (didWin) {
    winnings = bet * 2;
    userBalances[username] += bet; // Net profit is +bet
  } else {
    userBalances[username] -= bet;
  }

  gameLogs.unshift({
    username,
    type: "Gamble",
    amount: bet,
    detail: `Rolled ${roll} (${isHigh ? "High" : "Low"}). ${didWin ? "Won 2x!" : "Lost Bet."}`,
    timestamp: new Date().toISOString(),
    success: didWin
  });

  res.json({
    roll,
    result: isHigh ? "High" : "Low",
    win: didWin,
    winnings,
    newBalance: userBalances[username]
  });
});

// Payout casino winnings directly back to Mulla Wallet!
app.post("/api/withdraw", async (req, res) => {
  const { username, amount, currency } = req.body;

  if (!username || !amount || Number(amount) <= 0) {
    return res.status(400).json({ error: "Invalid parameters" });
  }

  const payout = Number(amount);
  if (userBalances[username] === undefined || userBalances[username] < payout) {
    return res.status(400).json({ error: "Insufficient casino balance to withdraw." });
  }

  await ensureKeys();
  if (!API_KEYS.secretKey) {
    return res.status(400).json({ error: "Merchant API keys are not configured. Please open/login to the Business Suite on http://localhost:3001 first to generate keys, or configure them manually in Settings." });
  }

  try {
    // Send payout/refund transfer from merchant wallet to receiver username
    const response = await fetch("http://localhost:3000/api/checkout/transfers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEYS.secretKey}`
      },
      body: JSON.stringify({
        receiver_username: username,
        amount: payout,
        currency: currency || "USD",
        description: `Casino Payout Winnings to @${username}`
      })
    });

    const data = await response.json();
    
    if (response.ok && data.success) {
      // Deduct from casino balance
      userBalances[username] -= payout;

      gameLogs.unshift({
        username,
        type: "Withdrawal",
        amount: payout,
        detail: `Withdrew winnings to Mulla @${username} (TX: ${data.transactionId.substring(0, 8)})`,
        timestamp: new Date().toISOString(),
        success: true
      });

      res.json({
        success: true,
        transactionId: data.transactionId,
        newBalance: userBalances[username]
      });
    } else {
      res.status(400).json({ error: data.error || "Payout transfer rejected by Mulla ledger" });
    }
  } catch (err) {
    res.status(500).json({ error: "Payout connection failed: " + err.message });
  }
});

app.listen(port, () => {
  console.log(`[Merchant Test Site] Running at http://localhost:${port}`);
});
