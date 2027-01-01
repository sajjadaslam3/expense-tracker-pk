# Expense tracker for Pakistan

A monthly expense tracker for cash, bank and wallet accounts, in English and Roman Urdu. There is no login and no server: your entries stay in your own browser.

**[Try the demo with made-up data](https://sajjadaslam3.github.io/expense-tracker-pk/?demo)** or [start using the app](https://sajjadaslam3.github.io/expense-tracker-pk/).

<p>
  <img src="docs/month.png" width="240" alt="Month page on a phone, with the total balance, cash, bank and savings" />
  <img src="docs/report.png" width="240" alt="Six-month report with a bar for each month" />
  <img src="docs/add-roman-urdu.png" width="240" alt="Adding a petrol entry, in Roman Urdu" />
</p>

![Month page on a computer](docs/desktop.png)

All amounts in these pictures are made up.

## What it does

- **Accounts:** keeps cash, bank and wallet apps such as JazzCash apart, and shows them combined. Taking cash from an ATM is a transfer, so it is never counted as spending.
- **Savings:** prize bonds, saved cash and bank savings have their own balances.
- **Categories:** add your own, with an icon, a colour and an optional monthly limit that warns you when you get close.
- **Salary:** added by itself on the day you choose each month.
- **Petrol:** enter litres and the meter reading to see your km per litre and cost per km.
- **Report:** 3, 6 or 12 months by category, with a CSV download for Excel.
- **Two languages:** switch between English and Roman Urdu at any time.

## Where your data is kept

Everything is saved in your browser's `localStorage`. The page's security policy blocks it from sending data anywhere.

This also means:

- Your phone and your computer do not share entries. To move them, use **Accounts → Save backup** on one and **Restore backup** on the other. Restoring replaces what is there.
- Clearing the browser's site data deletes your entries. Save a backup often.
- Safari can delete a site's data after seven days of browser use without a visit. On an iPhone, use **Share → Add to Home Screen** before you start, and always open the app from there. The Home Screen app keeps its own entries, apart from those in Safari.
- Backup files are not encrypted, so keep them somewhere private.

## Run it on your computer

There is nothing to build. The app uses JavaScript modules, which browsers do not load from a double-clicked file, so it needs a small local web server:

```sh
git clone https://github.com/sajjadaslam3/expense-tracker-pk.git
cd expense-tracker-pk
python3 -m http.server 8080
```

Then open <http://localhost:8080>, or <http://localhost:8080/?demo> for the demo.

Run the tests with Node.js 20 or newer. There are no packages to install:

```sh
npm test
```

## How the code is arranged

Plain HTML, CSS and JavaScript, with no framework.

| Path                         | What is in it                                                        |
| ---------------------------- | -------------------------------------------------------------------- |
| `js/main.js`                 | Starts the app and connects clicks to actions                        |
| `js/config.js`               | Starting accounts, categories and colours. Change your defaults here |
| `js/calc.js`                 | Balances, savings, fuel average and salary, as pure functions        |
| `js/store.js`, `js/model.js` | Saving to the browser, and checking everything that is read back     |
| `js/state.js`                | What is on screen now                                                |
| `js/views/`                  | The Month, Report and Accounts pages                                 |
| `js/forms/`                  | The forms for entries, categories, accounts, salary and backup       |
| `js/translations.js`         | Roman Urdu text, keyed by the English                                |
| `tests/`                     | Tests for the sums, storage, backups and translations                |

To add another language, start from `js/translations.js` and `js/i18n.js`.

## Licence

[MIT](LICENSE). You may use, change and share it if you keep the copyright notice. Icons are from [Lucide](https://lucide.dev); see [THIRD-PARTY.md](THIRD-PARTY.md).
