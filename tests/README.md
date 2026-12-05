# Tests

Run these before every release. They use made-up data and never touch the shop's real data or sync repo.

## Engine tests (jsdom, no browser)
```
cd tests && npm install && npm test
```
`t2.js` (billing engine, 19 PASS + 2 known test-only FAILs: "MJ logo", net-mode regex) and `sy2.js` (encrypted sync merge, 10 PASS).

## Workflow tests (Playwright + Chrome, phone-sized screen)
Serve the app, then run each script:
```
python3 -m http.server 8765        # from the repo root, in another terminal
pip install playwright
CHROME=/path/to/chrome BASE=http://localhost:8765/index.html OUT=/tmp/run/ python3 tests/fullrun.py
```
| Script | Covers | Expected |
|---|---|---|
| fullrun.py | Every activity: rates, karigars, estimate → order → job → receive → invoice, costing print, cancel/refund, old gold, ledger, backup/restore | 68 PASS |
| stonetest.py | Diamonds & stones: stone lines, carats, cost, job stones, invoice + costing | 20 PASS |
| silvertest.py | Silver rates, silver bills/orders/jobs, separate karigar balances | 23 PASS |
| ogotest.py | Old articles received on orders → invoice old gold exchange | 10 PASS |
| picktest.py | New bill offers open orders to bill from | 12 PASS |
| rotest.py | Round-off of excess gold on bills and small karigar balances | 14 PASS |

`OUT` collects screenshots and PDFs. Any FAIL or a non-empty `errors [...]` line blocks a release.
