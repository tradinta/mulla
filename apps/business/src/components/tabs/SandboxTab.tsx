import React from "react";

interface SandboxTabProps {
  email: string;
  setEmail: (email: string) => void;
  checkoutLoading: boolean;
  handleCheckoutDemo: (e: React.FormEvent) => void;
}

export function SandboxTab({
  email,
  setEmail,
  checkoutLoading,
  handleCheckoutDemo,
}: SandboxTabProps) {
  return (
    <div className="animate-fade-in">
      <div className="bg-surface-container-lowest border border-surface-container rounded-xl p-card-padding shadow-sm grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Product Info */}
        <div className="flex flex-col justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-widest text-primary font-bold">Apex Keyboard Co. Store</span>
            <h2 className="text-headline-lg font-bold text-primary mt-1 mb-3">Apex Pro Wireless</h2>
            <p className="text-body-md text-on-surface-variant leading-relaxed">
              Featuring next-generation hot-swappable tactile switches, double-shot PBT keycaps, customizable OLED smart screen, and hyper-fast 2.4Ghz wireless connectivity.
            </p>
          </div>
          
          <div className="border-t border-outline-variant/30 pt-4 mt-6">
            <div className="flex justify-between mb-2 text-sm">
              <span className="text-outline">Subtotal</span>
              <span className="font-semibold text-on-background">$149.00</span>
            </div>
            <div className="flex justify-between mb-2 text-sm">
              <span className="text-outline">Shipping</span>
              <span className="font-semibold text-tertiary-fixed-dim">FREE</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-dashed border-outline-variant text-base mt-2">
              <span className="font-bold text-on-background">Order Total</span>
              <span className="font-mono font-bold text-primary text-xl">$149.00</span>
            </div>
          </div>
        </div>

        {/* Checkout Form */}
        <form onSubmit={handleCheckoutDemo} className="space-y-4">
          <h3 className="text-title-md font-bold text-on-background">Sandbox E-commerce Checkout</h3>
          
          <div className="space-y-1">
            <span className="text-xs text-outline font-semibold block">Customer Email Address</span>
            <input 
              type="email" 
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all text-on-background" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <span className="text-xs text-outline font-semibold block">Billing Name</span>
            <input 
              type="text" 
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 text-sm text-outline cursor-not-allowed" 
              defaultValue="John Doe"
              disabled
            />
          </div>

          <div className="space-y-1">
            <span className="text-xs text-outline font-semibold block">Country</span>
            <input 
              type="text" 
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 text-sm text-outline cursor-not-allowed" 
              defaultValue="United States"
              disabled
            />
          </div>

          <button 
            type="submit" 
            className="w-full bg-primary hover:bg-primary-container text-on-primary font-bold py-3 rounded-lg text-sm transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={checkoutLoading}
          >
            {checkoutLoading ? "Opening Mulla Checkout..." : "Pay with Mulla"}
          </button>
          <p className="text-[10px] text-outline text-center">
            Simulates redirects to Mulla Checkout session URL.
          </p>
        </form>

      </div>
    </div>
  );
}
