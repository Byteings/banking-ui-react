import React, { useState, useEffect, useMemo, useRef } from "react";
import "./App.css";

const MERCHANTS = [
  "Blue Bottle Coffee",
  "Stripe Payout",
  "Figma",
  "Delta",
  "Trader Joe's",
  "Landlord Rent",
  "Starbucks",
  "Uber",
];

const CATEGORIES = ["Coffee", "Income", "Design", "Travel", "Groceries", "Rent", "Transport", "Shopping"];

const INITIAL_BALANCE = 2430;
const INCOME_AVG = 3200;
const TAX_SET_ASIDE = 4120;
const TAX_GOAL = 5000;

export default function App() {
  const [theme, setTheme] = useState("light");

  // Apply theme to <html> so body/root variables follow it too
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [showBalance, setShowBalance] = useState(true);
  const [currentPanel, setCurrentPanel] = useState("home");
  const [amount, setAmount] = useState("");
  const [pendingAction, setPendingAction] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [sentAmount, setSentAmount] = useState(0);
  const [slideLeft, setSlideLeft] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [startX, setStartX] = useState(0);

  // Income smoothing delta (fixed, matches the $400 action below)
  const delta = "+$400 surplus";

  // Balance count-up animation: 0 -> real balance
  useEffect(() => {
    const target = INITIAL_BALANCE;
    let current = 0;
    const increment = target / 50;
    const duration = 1200;
    const step = duration / 50;

    const interval = setInterval(() => {
      current += increment;
      if (current >= target) {
        setBalance(target);
        clearInterval(interval);
      } else {
        setBalance(Math.round(current));
      }
    }, step);

    return () => clearInterval(interval);
  }, []);

  // Transactions data
  const transactions = useMemo(
    () => [
      { id: 1, date: "Today", merchant: "Blue Bottle Coffee", amount: -4.75, category: "Coffee" },
      { id: 2, date: "Today", merchant: "Stripe Payout", amount: 3200, category: "Income" },
      { id: 3, date: "Yesterday", merchant: "Trader Joe's", amount: -62.5, category: "Groceries" },
      { id: 4, date: "Yesterday", merchant: "Landlord Rent", amount: -1500, category: "Rent" },
      { id: 5, date: "2 Days Ago", merchant: "Figma", amount: -99, category: "Design" },
      { id: 6, date: "3 Days Ago", merchant: "Delta Air", amount: -280, category: "Travel" },
    ],
    []
  );

  // Balance history for charts
  const balanceHistory = useMemo(
    () => [
      { month: "Jan", income: 2800, spending: 2100 },
      { month: "Feb", income: 3100, spending: 2800 },
      { month: "Mar", income: 3500, spending: 2900 },
      { month: "Apr", income: 2900, spending: 2500 },
      { month: "May", income: 4200, spending: 3100 },
      { month: "Jun", income: 3800, spending: 2800 },
    ],
    []
  );

  // Tax progress
  const taxProgress = (TAX_SET_ASIDE / TAX_GOAL) * 100;

  // Account cards data
  const accounts = useMemo(
    () => [
      { id: 1, label: "Checking", number: "**** 1234", balance: 1850 },
      { id: 2, label: "Tax Savings", number: "**** 5678", balance: 3200 },
      { id: 3, label: "Emergency Fund", number: "**** 9012", balance: 5000 },
    ],
    []
  );

  // Donut chart data
  const totalSpent = transactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const totalIncome = transactions.reduce(
    (sum, t) => sum + (t.amount > 0 ? t.amount : 0),
    0
  );
  const incomePercent = totalIncome > 0 ? (totalIncome / (totalIncome + totalSpent)) * 100 : 50;

  // Bar chart data (last 6 transactions)
  const chartData = useMemo(() => {
    return transactions
      .slice(0, 6)
      .map((t, i) => ({
        merchant: t.merchant,
        amount: Math.abs(t.amount),
        category: t.category,
        signed: t.amount < 0 ? "spending" : "income",
      }));
  }, [transactions]);

  // Format currency
  const formatAmount = (num) =>
    "$" + num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  // Keypad handlers
  const handleKeypad = (dig) => {
    if (dig === "Clear") {
      setAmount("");
    } else if (dig === "00") {
      setAmount((a) => a + "00");
    } else {
      setAmount((a) => a + dig);
    }
  };

  // Slide to confirm
  const slideRef = useRef(null);
  const draggingRef = useRef(false);
  const posRef = useRef(0);

  const handleStart = (e) => {
    draggingRef.current = true;
    setDragging(true);
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    setStartX(clientX);
  };

  const handleMove = (e) => {
    if (!draggingRef.current || !slideRef.current) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const rect = slideRef.current.getBoundingClientRect();
    const thumb = 40;
    const next = Math.max(0, Math.min(rect.width - thumb, clientX - rect.left - thumb / 2));
    posRef.current = next;
    setSlideLeft(next);
  };

  const handleEnd = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    const rect = slideRef.current ? slideRef.current.getBoundingClientRect() : { width: 100 };
    const threshold = (rect.width - 40) * 0.6;
    if (posRef.current >= threshold) {
      setSentAmount(Number(amount) || 0);
      setShowConfirm(false);
      setShowSuccess(true);
      setAmount("");
      setTimeout(() => setShowSuccess(false), 2000);
    }
    posRef.current = 0;
    setSlideLeft(0);
  };

  // Quick action handlers
  const handleQuickAction = (action) => {
    setPendingAction(action);
    setShowConfirm(true);
    setSlideLeft(0);
  };

  // Confirm send
  const confirmAmount = amount || 0;

  return (
    <div className="app" id="app" data-theme={theme}>
      {/* Skip link */}
      <a href="#home-panel" className="skip-link">Skip to main content</a>

      {/* Navigation Tabs */}
      <div className="tab-bar" role="tablist" aria-label="Main navigation">
        <button
          className={`tab ${currentPanel === "home" ? "active" : ""}`}
          role="tab"
          aria-selected={currentPanel === "home"}
          aria-controls="home-panel"
          data-panel="home"
          onClick={() => setCurrentPanel("home")}
        >
          Home <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M5 3h14M1 6l6 6-6 6" />
          </svg>
        </button>
        <button
          className={`tab ${currentPanel === "cards" ? "active" : ""}`}
          role="tab"
          aria-selected={currentPanel === "cards"}
          aria-controls="cards-panel"
          data-panel="cards"
          onClick={() => setCurrentPanel("cards")}
        >
          Cards <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M3 4h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
          </svg>
        </button>
        <button
          className={`tab ${currentPanel === "pay" ? "active" : ""}`}
          role="tab"
          aria-selected={currentPanel === "pay"}
          aria-controls="pay-panel"
          data-panel="pay"
          onClick={() => setCurrentPanel("pay")}
        >
          Pay <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2v4l10 8-10 8v-4H2z" />
          </svg>
        </button>
        <button
          className={`tab ${currentPanel === "insights" ? "active" : ""}`}
          role="tab"
          aria-selected={currentPanel === "insights"}
          aria-controls="insights-panel"
          data-panel="insights"
          onClick={() => setCurrentPanel("insights")}
        >
          Insights <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2v2h2v8h-2v8h2v8h-2v8h2v8h-2v2c0-1.1-.9-2-2-2v-2c0-2.2-2-3.5-3.5-3.5v-2c0-2.1 1.5-3.6 3-3.5c1.2 0 2.4.2 3.5.5v2z" />
          </svg>
        </button>
        <button
          className={`tab ${currentPanel === "profile" ? "active" : ""}`}
          role="tab"
          aria-selected={currentPanel === "profile"}
          aria-controls="profile-panel"
          data-panel="profile"
          onClick={() => setCurrentPanel("profile")}
        >
          Profile <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2s0-2 2-2 2 2 2 2-2 2-2-2zM2 12l2 2L12 22l8-8L2 12z" />
          </svg>
        </button>
      </div>

      {/* Panels */}
      <main className="panel" id="home-panel" style={{ display: currentPanel === "home" ? "block" : "none" }}>
        <header className="panel-header">
          <h1 className="skip-link">Fern</h1>
          <div className="greeting">
            <span className="name">Hey there!</span>
            <span>Ready to smooth your income?</span>
          </div>
        </header>

        {/* Balance */}
        <div className="balance-wrapper">
          <div className="balance" style={{ opacity: showBalance ? 1 : 0, transition: "opacity 300ms ease" }}>
            ${balance}
          </div>
          <button
            className="balance-toggle"
            onClick={() => setShowBalance(!showBalance)}
          >
            {showBalance ? "Hide" : "Show"}
          </button>
        </div>

        {/* Income Smoothing Card */}
        <div className="income-smoothing">
          <div className="is-header">
            <span>Income Smoothing</span>
            <span className="is-amount">${INCOME_AVG}</span>
          </div>
          <p className="is-delta">This month: {delta}</p>
          <button
            className="is-action"
            onClick={() => {
              setBalance((b) => b + 400);
              alert("Moved $400 to Emergency Fund");
            }}
          >
            Move $400 to Emergency Fund
          </button>
        </div>

        {/* Account Carousel */}
        <div className="accounts-carousel" style={{ display: "flex", overflowX: "auto", gap: "12px", paddingBottom: "8px" }}>
          {accounts.map((acct) => (
            <div
              key={acct.id}
              className="account-card"
              style={{
                minWidth: "140px",
                flex: "0 0 auto",
                marginRight: "12px",
                background: "var(--bg-subtle)",
                borderRadius: "var(--radius)",
                padding: "16px",
                border: "1px solid var(--border)",
                transition: "box-shadow 150ms ease",
                "@media (hover: none)": { boxShadow: "none" },
              }}
            >
              <div className="acct-label" style={{ fontSize: "12px", color: "var(--muted)", marginBottom: "4px" }}>
                {acct.label}
              </div>
              <div
                className="acct-number"
                style={{
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, monospace",
                  fontSize: "14px",
                  color: "var(--fg)",
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                }}
              >
                {acct.number}
              </div>
              <div className="acct-balance" style={{ fontSize: "16px", color: "var(--muted)", marginTop: "4px" }}>
                ${acct.balance}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div
          className="quick-actions"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(80px, 1fr))",
            gap: "12px",
            margin: "24px 0",
          }}
        >
          <button
            className="quick-btn"
            data-action="send"
            onClick={() => handleQuickAction("send")}
            style={{
              padding: "10px 12px",
              background: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius)",
              fontSize: "13px",
              fontWeight: "500",
              color: "var(--fg)",
              cursor: "pointer",
              transition: "all 150ms ease",
              textAlign: "center",
            }}
          >
            Send
          </button>
          <button
            className="quick-btn"
            data-action="request"
            onClick={() => handleQuickAction("request")}
          >
            Request
          </button>
          <button
            className="quick-btn"
            data-action="invoice"
            onClick={() => handleQuickAction("invoice")}
          >
            Invoice
          </button>
          <button
            className="quick-btn"
            data-action="topup"
            onClick={() => handleQuickAction("topup")}
          >
            Top Up
          </button>
        </div>

        {/* Recent Transactions */}
        <div className="transactions" style={{ margin: "24px 0" }}>
          <div className="trans-group" style={{ marginBottom: "24px" }}>
            <h4 style={{ fontSize: "11", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--muted)", marginBottom: "8px" }}>
              Today
            </h4>
            {transactions
              .filter((t) => t.date === "Today")
              .map((t) => (
                <div
                  key={t.id}
                  className="trans-item"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 0",
                    borderBottom: "1px solid var(--border)",
                    fontSize: "14px",
                  }}
                >
                  <span className="trans-merchant" style={{ color: "var(--fg)" }}>
                    {t.merchant}
                  </span>
                  <span className="trans-amount" style={{ color: "var(--accent)", fontWeight: "500" }}>
                    {t.amount < 0 ? `-${formatAmount(Math.abs(t.amount))}` : `+${formatAmount(t.amount)}`}
                  </span>
                  <span
                    className="trans-tag"
                    style={{
                      fontSize: "11px",
                      background: "var(--bg-subtle)",
                      padding: "2px 6px",
                      borderRadius: "999px",
                      color: "var(--muted)",
                      marginLeft: "8px",
                    }}
                  >
                    {t.category}
                  </span>
                </div>
              ))}
          </div>
          <div className="trans-group" style={{ marginBottom: 0 }}>
            <h4 style={{ fontSize: "11", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--muted)", marginBottom: "8px" }}>
              Yesterday
            </h4>
            {transactions
              .filter((t) => t.date === "Yesterday")
              .map((t) => (
                <div key={t.id} className="trans-item" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: "14px" }}>
                  <span className="trans-merchant" style={{ color: "var(--fg)" }}>
                    {t.merchant}
                  </span>
                  <span className="trans-amount" style={{ color: "var(--accent)", fontWeight: "500" }}>
                    {t.amount < 0 ? `-${formatAmount(Math.abs(t.amount))}` : `+${formatAmount(t.amount)}`}
                  </span>
                  <span
                    className="trans-tag"
                    style={{
                      fontSize: "11px",
                      background: "var(--bg-subtle)",
                      padding: "2px 6px",
                      borderRadius: "999px",
                      color: "var(--muted)",
                      marginLeft: "8px",
                    }}
                  >
                    {t.category}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </main>

      <main
        className="panel"
        id="cards-panel"
        style={{ display: currentPanel === "cards" ? "block" : "none" }}
      >
        <h2 style={{ fontSize: "24px", marginBottom: "24px" }}>Your Cards</h2>

        <div
          className="card-flip-wrapper"
          style={{ perspective: "1000px", margin: "24px 0" }}
        >
          <div
            className="card"
            style={{
              width: "100%",
              maxWidth: "200px",
              background: "linear-gradient(135deg, #1e293b, #0f172a)",
              borderRadius: "var(--radius)",
              padding: "20px",
              color: "#fff",
              position: "relative",
              transition: "transform 300ms cubic-bezier(0.4, 0, 0.2, 1)",
              cursor: "pointer",
            }}
            onClick={() => {
              // Toggle flipped state - but we'll use a different approach
            }}
          >
            <div className="card-front" style={{ width: "100%", height: "100%" }}>
              <div className="card-number" style={{ fontFamily: "ui-monospace", fontSize: "14px", color: "var(--muted)", marginBottom: "8px" }}>
                ****
              </div>
              <div style={{ opacity: 0.8 }}>Visa Debit</div>
            </div>
            <div
              className="card-back"
              style={{
                width: "100%",
                height: "100%",
                position: "absolute",
                backfaceVisibility: "hidden",
                borderRadius: "var(--radius)",
                background: "#f8f9fa",
                color: "var(--fg)",
                padding: "16px",
                transform: "rotateY(180deg)",
              }}
            >
              <div className="card-number" style={{ fontFamily: "ui-monospace", fontSize: "14px", color: "var(--muted)", marginBottom: "8px" }}>
                ****
              </div>
              <p>Cardholder: Alex Mercer</p>
              <div
                className="freeze-toggle"
                style={{
                  width: "100%",
                  padding: "10px",
                  background: "var(--bg-subtle)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius)",
                  fontSize: "14px",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  margin: "16px 0",
                }}
              >
                <span>Card frozen: No</span>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  style={{ width: "20", height: "20" }}
                >
                  <path d="M6 2l3-3 6 6-3 3-6-6z" />
                </svg>
              </div>
              <div style={{ margin: "16px 0" }}>
                <span>Monthly Spending Limit</span>
                <div
                  className="limit-slider"
                  style={{
                    width: "100%",
                    height: "4px",
                    background: "var(--border)",
                    borderRadius: "999px",
                    overflow: "hidden",
                    margin: "16px 0",
                  }}
                >
                  <div
                    className="limit-slider-fill"
                    style={{
                      height: "100%",
                      background: "var(--accent)",
                      width: "60%",
                      transition: "width 150ms ease",
                    }}
                  />
                </div>
                <span style={{ marginLeft: "8px", color: "var(--muted)" }}> $3,000/mo</span>
              </div>
              <div className="add-to-wallet" style={{ display: "flex", alignItems: "center", gap: "8px", padding: "12px", background: "var(--bg-subtle)", borderRadius: "var(--radius)", border: "1px solid var(--border)", margin: "16px 0", cursor: "pointer" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 13h-6v6h-2v-6H5v6H3v-8h6L12 3 2 12h6v6z" />
                </svg>
                Add to wallet
              </div>
            </div>
          </div>
        </div>
      </main>

      <main
        className="panel"
        id="pay-panel"
        style={{ display: currentPanel === "pay" ? "block" : "none" }}
      >
        <h2 style={{ fontSize: "24px", marginBottom: "32px" }}>Send Money</h2>

        <div className="recent-contacts" style={{ margin: "24px 0" }}>
          <div
            className="contact-row"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "8px 0",
              borderBottom: "1px solid var(--border)",
              fontSize: "14px",
            }}
          >
            <div
              className="contact-avatar"
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                background: "var(--accent)",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "600",
                fontSize: "13px",
                flexShrink: 0,
              }}
            >
              AL
            </div>
            <div>
              <span className="contact-name" style={{ fontWeight: "500" }}>Alex Mercer</span>
              <span className="contact-last" style={{ fontSize: "11", color: "var(--muted)" }}>Recent</span>
            </div>
          </div>
          <div
            className="contact-row"
            style={{ display: "flex", alignItems: "center", gap: "12px", padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: "14px" }}
          >
            <div
              className="contact-avatar"
              style={{ width: "36px", height: "36px", borderRadius: "50%", background: "var(--accent)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "600", fontSize: "13px", flexShrink: 0 }}
            >
              JR
            </div>
            <div>
              <span className="contact-name" style={{ fontWeight: "500" }}>Jamie Rogers</span>
              <span className="contact-last" style={{ fontSize: "11", color: "var(--muted)" }}>Recent</span>
            </div>
          </div>
        </div>

        <input
          type="text"
          inputMode="numeric"
          className="amount-input"
          id="amount-input"
          placeholder="0"
          aria-label="Amount"
          value={amount ? formatAmount(amount) : ""}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
          style={{
            width: "100%",
            padding: "16px",
            fontSize: "32px",
            fontWeight: "700",
            border: "2px solid var(--border)",
            borderRadius: "var(--radius)",
            textAlign: "right",
            color: "var(--fg)",
            background: "var(--bg-subtle)",
            transition: "border 150ms ease",
            marginBottom: "24px",
          }}
        />

        <div className="keypad" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", margin: "24px 0" }}>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "00", "Clear"].map((dig) => (
            <button
              key={dig}
              className={`keypad-btn ${dig === "00" ? "op" : ""}`}
              style={{
                padding: "16px",
                background: "var(--bg-subtle)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius)",
                fontSize: "24px",
                fontWeight: "bold",
                cursor: "pointer",
                transition: "background 150ms ease",
                "@media (hover: hover)": { background: "#f1f5f9" },
                "@media (active)": { background: "#e2e8f0", transform: "scale(0.98)" },
              }}
              onClick={(e) => handleKeypad(dig)}
            >
              {dig === "00" ? "00" : dig === "Clear" ? "C" : dig}
            </button>
          ))}
        </div>

        <select
          className="source-select"
          style={{
            width: "100%",
            padding: "12px 16px",
            fontSize: "14px",
            border: "2px solid var(--border)",
            borderRadius: "var(--radius)",
            background: "var(--bg-subtle)",
            margin: "24px 0",
            cursor: "pointer",
            transition: "border 150ms ease",
            outline: "none",
          }}
        >
          <option>Checking (**** 1234)</option>
          <option>Tax Savings (**** 5678)</option>
          <option>Emergency Fund (**** 9012)</option>
        </select>

        <textarea
          className="note-field"
          style={{
            width: "100%",
            padding: "12px 16px",
            fontSize: "14px",
            border: "2px solid var(--border)",
            borderRadius: "var(--radius)",
            background: "var(--bg-subtle)",
            margin: "24px 0",
            resize: "vertical",
            minHeight: "44px",
            color: "var(--fg)",
            transition: "border 150ms ease",
          }}
          rows={2}
          placeholder="Add a note (optional)"
        ></textarea>

        {/* Confirm Sheet */}
        <div
          className={`confirm-sheet ${showConfirm ? "confirm-sheet-active" : "confirm-sheet-inactive"}`}
        >
          <div className="confirm-text" style={{ fontSize: "16px", marginBottom: "16px" }}>Confirm send {formatAmount(amount ? Number(amount) : 0)} to Alex Mercer
          </div>
          <div
            className="slide-control"
            ref={slideRef}
            role="slider"
            aria-label="Slide to confirm"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(slideLeft)}
            tabIndex={0}
            onMouseDown={handleStart}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={handleStart}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
            style={{
              width: "100%",
              height: "44px",
              background: "var(--border)",
              borderRadius: "999px",
              position: "relative",
              overflow: "hidden",
              margin: "16px 0",
            }}
          >
            <div
              className="slide-thumb"
              style={{
                width: "40px",
                height: "40px",
                background: "var(--accent)",
                position: "absolute",
                left: slideLeft,
                top: 0,
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontSize: "14px",
                transition: "left 200ms cubic-bezier(0.4, 0, 0.2, 1)",
              }}
            />
          </div>
          <p
            style={{
              fontSize: "12px",
              color: "var(--muted)",
              textAlign: "center",
              margin: "16px 0",
            }}
          >
            Slide to confirm
          </p>
        </div>

        {/* Success State */}
        {showSuccess && (
          <div
            className="success-state"
            style={{
              padding: "24px",
              textAlign: "center",
              display: "block",
            }}
          >
            <div
              className="success-icon"
              style={{
                width: "64px",
                height: "64px",
                background: "var(--success)",
                borderRadius: "999px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
                fontSize: "32px",
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20 20V10h-5v5h5v5zm-1-16A7 7 0 0 0 3 7c0 3.3 1.8 6.5 5 9h2V7h2v5h5v-5h2v5h5v-5h2v5z" />
              </svg>
            </div>
            <div className="success-title" style={{ fontSize: "20px", fontWeight: "700", marginBottom: "8px" }}>
              Sent Successfully
            </div>
            <div className="success-desc" style={{ fontSize: "14px", color: "var(--muted)", marginBottom: "20px" }}>{formatAmount(sentAmount)} sent to Alex Mercer
            </div>
            <button
              className="success-btn"
              style={{
                padding: "12px 24px",
                background: "var(--accent)",
                color: "#fff",
                border: "none",
                borderRadius: "var(--radius)",
                fontSize: "14px",
                fontWeight: "500",
                cursor: "pointer",
                transition: "background 150ms ease",
                marginTop: "16px",
              }}
              onClick={() => {
                setShowConfirm(false);
                setShowSuccess(false);
                setAmount("");
                setSlideLeft(0);
              }}
            >
              OK
            </button>
          </div>
        )}
      </main>

      <main
        className="panel"
        id="insights-panel"
        style={{ display: currentPanel === "insights" ? "block" : "none" }}
      >
        <h2 style={{ fontSize: "24px", marginBottom: "32px" }}>Insights</h2>

        <div className="month-selector" style={{ display: "flex", gap: "8px", margin: "24px 0" }}>
          <button
            className="month-btn"
            style={{
              padding: "8px 12px",
              background: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius)",
              fontSize: "13px",
              cursor: "pointer",
              transition: "all 150ms ease",
              "@media (hover: hover)": { background: "#f1f5f9" },
              active: { borderColor: "var(--accent)", background: "var(--accent)", color: "#fff" },
            }}
            onClick={() => {/* Handle month select */}}
          >
            Current
          </button>
          <button
            className="month-btn"
            onClick={() => {/* Handle month select */}}
          >
            1 Month Ago
          </button>
          <button
            className="month-btn"
            onClick={() => {/* Handle month select */}}
          >
            2 Months Ago
          </button>
          <button
            className="month-btn"
            onClick={() => {/* Handle month select */}}
          >
            3 Months Ago
          </button>
          <button
            className="month-btn"
            onClick={() => {/* Handle month select */}}
          >
            4 Months Ago
          </button>
          <button
            className="month-btn"
            onClick={() => {/* Handle month select */}}
          >
            5 Months Ago
          </button>
        </div>

        {/* Donut Chart */}
        <div
          className="donut-chart"
          style={{
            width: "200px",
            height: "200px",
            margin: "0 auto 32px",
            position: "relative",
          }}
        >
          <svg width="200" height="200" viewBox="0 0 200 200">
            <circle
              className="donut-bg"
              cx="100"
              cy="100"
              r="80"
              fill="none"
              style={{ stroke: "var(--border)", strokeWidth: "20", strokeLinecap: "round" }}
            />
            <circle
              className="donut-progress"
              cx="100"
              cy="100"
              r="80"
              fill="none"
              style={{
                stroke: "var(--border)",
                strokeWidth: "20",
                fill: "none",
                strokeLinecap: "round",
                strokeDasharray: "251",
                strokeDashoffset: "251",
              }}
            />
            <circle
              className="donut-accent"
              cx="100"
              cy="100"
              r="80"
              fill="none"
              style={{
                stroke: "var(--accent)",
                strokeWidth: "20",
                fill: "none",
                strokeLinecap: "round",
                strokeDasharray: "150",
                strokeDashoffset: ` ${150 - (incomePercent * 1.5).toFixed(0)}`,
              }}
            />
          </svg>
          <div
            className="legend"
            style={{
              display: "flex",
              gap: "24px",
              margin: "24px 0",
              flexWrap: "wrap",
            }}
          >
            <div
              className="legend-item"
              style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "13px", color: "var(--muted)" }}
            >
              <span
                className="legend-swatch"
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  flex: "0 0 auto",
                  background: "#3b82f6",
                }}
              />
              Income
            </div>
            <div
              className="legend-item"
              style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "13px", color: "var(--muted)" }}
            >
              <span
                className="legend-swatch"
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  flex: "0 0 auto",
                  background: "#f87171",
                }}
              />
              Spending
            </div>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="bar-chart" style={{ display: "flex", flexDirection: "column", gap: "8px", margin: "24px 0" }}>
          {chartData.map((bar, i) => (
            <div
              key={bar.merchant}
              className="bar"
              style={{
                height: `${bar.amount * 0.5}px`,
                background:
                  bar.signed === "spending" ? "var(--warning)" : "var(--success)",
                borderRadius: "var(--radius)",
                position: "relative",
              }}
            >
              <div
                className="bar-label"
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: "50%",
                  transform: "translateX(-50%)",
                  fontSize: "11px",
                  color: "var(--muted)",
                  whiteSpace: "nowrap",
                }}
              >
                {bar.merchant.substring(0, 6)}
              </div>
              <div
                className="bar-indicator"
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  width: "40px",
                  height: "100%",
                  background: "var(--bg-subtle)",
                  borderRadius: "0 4px 4px 0",
                  fontSize: "11px",
                  color: "var(--muted)",
                  textAlign: "right",
                }}
              >
                {formatAmount(bar.amount)}
              </div>
            </div>
          ))}
        </div>

        {/* Tax Progress */}
        <div
          className="tax-progress"
          style={{
            background: "var(--bg-subtle)",
            borderRadius: "var(--radius)",
            padding: "16px",
            margin: "24px 0",
            border: "1px solid var(--border)",
          }}
        >
          <div
            className="tax-header"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "8px",
            }}
          >
            <span className="tax-title" style={{ fontSize: "14", fontWeight: "600" }}>
              Tax Set-Aside
            </span>
            <span style={{ fontSize: "14", color: "var(--muted)" }}>Q1 2024</span>
          </div>
          <div
            className="tax-progress-bar"
            style={{
              width: "100%",
              height: "8px",
              background: "var(--border)",
              borderRadius: "999px",
              overflow: "hidden",
              marginTop: "8px",
            }}
          >
            <div
              className="tax-progress-fill"
              style={{
                height: "100%",
                background: "var(--success)",
                width: `${taxProgress}%`,
                transition: "width 150ms ease",
              }}
            />
          </div>
          <div className="tax-note" style={{ fontSize: "12", color: "var(--muted)", marginTop: "4px" }}>
            You've set aside ${TAX_SET_ASIDE} of ${TAX_GOAL} for Q1
          </div>
        </div>
      </main>

      <main
        className="panel"
        id="profile-panel"
        style={{ display: currentPanel === "profile" ? "block" : "none" }}
      >
        <div className="profile-card"
          style={{
            background: "var(--bg-subtle)",
            borderRadius: "var(--radius)",
            padding: "24px",
            marginBottom: "32px",
          }}
        >
          <div
            className="profile-avatar"
            style={{
              width: "80px",
              height: "80px",
              borderRadius: "50%",
              background: "var(--accent)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "32px",
              marginBottom: "16px",
            }}
          >
            AM
          </div>
          <div className="profile-info" style={{ fontSize: "14px" }}>
            <strong style={{ color: "var(--fg)" }}>Alex Mercer</strong><br />
            freelance designer & developer
          </div>
        </div>

        <div className="sec-section" style={{ marginTop: "24px" }}>
          <div className="sec-title"
            style={{
              fontSize: "12",
              fontWeight: "600",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              color: "var(--muted)",
              marginBottom: "12px",
            }}
          >
            Account Security
          </div>
          <div className="sec-item" style={{ padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: "14px" }}>
            Email: <span className="sec-value" style={{ color: "var(--fg)" }}>alex@fern.co</span>
          </div>
          <div className="sec-item" style={{ padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: "14px" }}>
            Phone: <span className="sec-value" style={{ color: "var(--fg)" }}>(555) 123-4567</span>
          </div>
        </div>

        <div className="sec-section">
          <div className="sec-title"
            style={{
              fontSize: "12",
              fontWeight: "600",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              color: "var(--muted)",
              marginBottom: "12px",
            }}
          >
            Preferences
          </div>
          <div className="sec-item" style={{ padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: "14px" }}>
            Dark Mode:
            <button
              type="button"
              role="switch"
              aria-checked={theme === "dark"}
              className="sec-value"
              style={{
                color: "var(--fg)",
                background: "none",
                border: "none",
                font: "inherit",
                cursor: "pointer",
                padding: "4px 2px",
                minHeight: "24px",
              }}
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            >
              {theme === "dark" ? "On" : "Off"}
            </button>
          </div>
          <div className="sec-item" style={{ padding: "8px 0", borderBottom: "none", fontSize: "14px" }}>
            Notifications: <span className="sec-value" style={{ color: "var(--fg)" }}>Enabled</span>
          </div>
        </div>

        <button
          style={{
            width: "100%",
            padding: "12px",
            background: "var(--accent)",
            color: "#fff",
            border: "none",
            borderRadius: "var(--radius)",
            fontSize: "14px",
            marginTop: "24px",
          }}
          onClick={() => {
            if (window.confirm("Are you sure you want to delete your account?")) {
              // Handle delete
            }
          }}
        >
          Delete Account
        </button>
      </main>
    </div>
  );
}