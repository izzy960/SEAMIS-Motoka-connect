# Motoka Connect

A student project prototype for a car marketplace that connects **buyers**, **dealers**, and **investors**.

"Motoka" is Nigerian slang for "car" — the idea is a Nigerian-market platform where:

1. **Buyers** browse dealer inventory and negotiate a real price directly with the dealer, round by round, instead of a fixed "take it or leave it" listing.
2. **Dealers** track their inventory, see live negotiations happening on their cars, and see how much capital investors have put behind them.
3. **Investors** put money behind a dealer's inventory (instead of, say, just leaving it in a savings account) and earn a share of the profit whenever that dealer sells a car.

## How to run it

No installation needed — it's plain HTML/CSS/JS.

1. Download this folder.
2. Open `index.html` in any modern browser (Chrome, Edge, Firefox).

There is no backend or database: all data (cars, dealers, negotiations, investments) lives in memory in `app.js` and resets if you refresh the page. That's intentional for a demo/prototype — see "Next steps" below for how a real version would differ.

## How the demo works

Use the **Buyer / Dealer / Investor** switch at the top to change roles instantly (this simulates three different accounts, since there's no login system in this demo).

- **As a Buyer:** browse the car grid, filter by type or search by make/model, and click "Start negotiation" on any car. Enter an offer — the dealer will either accept it (if it's close enough to the asking price), counter with a number in between, or hold firm after a few rounds. You can accept the dealer's counter or walk away.
- **As a Dealer:** pick which dealer account you're viewing from the dropdown, and see that dealer's inventory value, live negotiation threads, capital raised from investors, and cars sold so far.
- **As an Investor:** you start with a ₦5,000,000 demo wallet. Put money behind any dealer's funding goal. If that dealer sells a car while you're invested, you automatically receive a share of the profit, proportional to how much of that dealer's total raised capital is yours.

Every closed deal, investment, and payout appears in the **Recent activity** feed at the bottom of the page.

## The negotiation rule (how the "AI dealer" decides)

This is a simple, transparent rule — not a real AI — so it's easy to explain in a demo or presentation:

- If your offer is **95% or more** of the asking price, the dealer accepts immediately.
- Otherwise, the dealer counters roughly **halfway** between your offer and the asking price.
- After **4 rounds**, the dealer holds firm on their last counter — you either accept it or walk away.

## The investor payout rule

- Each car has an assumed cost basis of **78% of its asking price** (a stand-in for what it actually cost the dealer to acquire and prep the car).
- When a car sells, `profit = final price − cost basis`.
- **30% of that profit** is set aside for investors in that dealer, split proportionally by how much of the dealer's total raised capital each investor contributed.

Both rules are simplified on purpose, so they're easy to defend in a project write-up or viva — and easy to swap out for something more realistic later.

## Project structure

```
motoka-connect/
├── index.html    - page structure (header, hero, app mount point, ledger)
├── style.css     - design tokens, layout, and the "negotiation meter" component
├── app.js        - sample data, negotiation engine, investor logic, rendering
└── README.md     - this file
```

## Next steps (if this became a real product)

- Real accounts and authentication for buyers, dealers, and investors.
- A backend (e.g. Node/Express or Django) with a proper database instead of in-memory arrays, so data persists between sessions and across users.
- Real payments/escrow integration for both car purchases and investor deposits/withdrawals.
- Dealer-side manual negotiation (right now the dealer's responses are rule-based, not a real person typing back).
- Verification of dealer inventory and investor identity (KYC) before real money changes hands.
