import React from "react";

interface KeysTabProps {
  pubKey: string;
  secKey: string;
  showKeys: boolean;
  setShowKeys: (show: boolean) => void;
  onRegenerateKeys: () => void;
}

export function KeysTab({
  pubKey,
  secKey,
  showKeys,
  setShowKeys,
  onRegenerateKeys,
}: KeysTabProps) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-surface-container-lowest border border-surface-container rounded-xl p-card-padding shadow-sm">
        <h2 className="text-title-md font-semibold text-primary mb-4">Test Credentials</h2>

        <div className="space-y-4">
          <div>
            <span className="text-xs text-outline font-semibold block mb-1">Publishable Key</span>
            <div className="flex items-center justify-between bg-surface-container-low border border-outline-variant/50 rounded-lg p-3">
              <span className="font-mono text-sm text-on-background select-all">{pubKey}</span>
              <button
                className="text-primary font-bold text-xs hover:text-primary-container transition-colors"
                onClick={() => {
                  navigator.clipboard.writeText(pubKey);
                  alert("Copied publishable key!");
                }}
              >
                Copy
              </button>
            </div>
          </div>

          <div>
            <span className="text-xs text-outline font-semibold block mb-1">Secret Key</span>
            <div className="flex items-center justify-between bg-surface-container-low border border-outline-variant/50 rounded-lg p-3">
              <span className="font-mono text-sm text-on-background select-all">
                {showKeys ? secKey : "sk_test_••••••••••••••••••••••••••••••••••••••••"}
              </span>
              <div className="flex gap-3">
                <button
                  className="text-primary font-bold text-xs hover:text-primary-container transition-colors"
                  onClick={() => setShowKeys(!showKeys)}
                >
                  {showKeys ? "Hide" : "Reveal"}
                </button>
                <button
                  className="text-primary font-bold text-xs hover:text-primary-container transition-colors"
                  onClick={() => {
                    navigator.clipboard.writeText(secKey);
                    alert("Copied secret key!");
                  }}
                >
                  Copy
                </button>
              </div>
            </div>
          </div>
        </div>

        <button
          className="mt-6 px-4 py-2 border border-emergency-red/30 text-emergency-red hover:bg-emergency-red/10 rounded-lg text-xs font-semibold transition-colors"
          onClick={onRegenerateKeys}
        >
          Regenerate Credentials
        </button>
      </div>

      <div className="bg-surface-container-lowest border border-surface-container rounded-xl p-card-padding shadow-sm">
        <h2 className="text-title-md font-semibold text-primary mb-4">Integration Quickstart</h2>
        <div className="space-y-4 text-body-md text-on-surface-variant leading-relaxed">
          <p>Mulla provides a simple Stripe-like checkout experience. Build integration with standard backend HTTP requests:</p>

          <div className="space-y-1">
            <strong className="text-sm text-on-background">1. Create a Checkout Session (Server-side)</strong>
            <p className="text-xs text-outline mb-2">
              Send a POST request from your server containing the transaction details. Include your secret key in the Authorization header.
            </p>
            <pre className="bg-surface-container-low p-4 rounded-lg font-mono text-xs text-on-background border border-outline-variant/30 overflow-x-auto">
{`curl -X POST http://localhost:3000/api/checkout/sessions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${secKey}" \\
  -d '{
    "amount": 149.00,
    "currency": "USD",
    "product_name": "Elite Mechanical Keyboard",
    "product_description": "Wireless RGB mechanical keyboard",
    "success_url": "http://yourwebsite.com/success",
    "cancel_url": "http://yourwebsite.com/cancel"
  }'`}
            </pre>
          </div>

          <div className="space-y-1">
            <strong className="text-sm text-on-background">2. Redirect customer to Mulla Checkout</strong>
            <p className="text-xs text-outline mb-2">
              The response will return a checkout URL: <code className="bg-surface-container-low px-1 py-0.5 rounded font-mono">url: "http://localhost:3000/checkout?session_id=cs_test_..."</code>. 
              Redirect your customer to this URL to confirm the payment. Once they confirm or cancel:
            </p>
            <ul className="list-disc pl-5 text-xs text-outline space-y-1">
              <li>On success, they are redirected to your <code className="font-mono">success_url</code> with <code className="font-mono">?session_id=cs_...&amp;status=succeeded</code></li>
              <li>On cancel/failure, they are redirected to your <code className="font-mono">cancel_url</code> with <code className="font-mono">?session_id=cs_...&amp;status=failed&amp;reason=...</code> (reasons: <code className="font-mono">insufficient_funds</code>, <code className="font-mono">user_canceled</code>, etc.)</li>
            </ul>
          </div>

          <div className="space-y-1">
            <strong className="text-sm text-on-background">3. Verify Payment Status (Server-side)</strong>
            <p className="text-xs text-outline mb-2">
              To securely verify the transaction status, make a GET request from your server:
            </p>
            <pre className="bg-surface-container-low p-4 rounded-lg font-mono text-xs text-on-background border border-outline-variant/30 overflow-x-auto">
{`curl -H "Authorization: Bearer ${secKey}" \\
  http://localhost:3000/api/checkout/sessions/cs_test_...`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
