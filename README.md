# Rhythm Haven: UI Prototype

A clickable, front-end-only prototype of **Rhythm Haven**, a fictional Malaysian music streaming start-up ("a home for every sound"). Built for the *Systems Analysis and Design* (AAPP017-4-1-SYAD) group assignment at Asia Pacific University.

## Team Information
| Field | Details |
|---|---|
| **Module Code** | AAPP017-4-1-SYAD – Systems Analysis and Design |
| **Intake Code** | UCDF2607ICT |
| **Group No.** |  T11_Group 2  |
| **Team Leader** | Soo Jun Hin |
| **University** | Asia Pacific University (APU) |
| **Number of Members** | 5 |

> **Prototype only.** There is no back-end. All data is fake and saved in your own browser (`localStorage`). Rhythm Haven is a fictional case-study company, and no real payments, emails or accounts are involved.

## Links
| Resource | Link |
|---|---|
| GitHub Repository | https://github.com/Elliott7710/Rhythm_Haven |
| Live Demo | https://tubular-gelato-f6255a.netlify.app |
| Slide Deck | https://www.canva.com/design/DAHY5-LhEpg/wp192d15JSnOJOTddGODCQ/edit?ui=eyJBIjp7fX0 |



## What it shows

| Area | Pages |
|---|---|
| Listener | `index.html` (home and dashboard), `user.html` (sign in / sign up), `subscription.html`, `checkout.html`, `receipt.html`, `profile.html`, `wrapped.html` |
| Artist / Label | `artist.html` (request access, submit music, stats) |
| Staff / Manager | `logstaff.html`, `staff.html` (add music, verify privileges, process payments, review releases), `reports.html` (manager only, printable) |

**Main features**
- Basic (free) and Premium (paid monthly) plans, discounts, a 7-day free trial and loyalty points
- Paperless e-receipts
- Three user types (Normal User, Artist, Labelling Company) with staff verification
- Manager reports with sustainability indicators
- Year Wrapped

**Sustainability and accessibility**
- Data-saver mode that replaces the 3D animation with a light cover grid
- Reduce-motion option (also respects the browser setting)
- Text size and high-contrast settings
- Privacy controls (download or delete your data)
- Paperless receipts, keyboard-friendly tabs and forms, skip links and a responsive layout

## Run it

No build step. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

The home animation loads Three.js and the fonts from the internet. Without a connection the page falls back to the simple cover grid.

## Try the demo flow

1. Register on `user.html`, open **Plans**, choose a type and pay at **Checkout**. You get an e-receipt, Premium turns on and points are added.
2. Choose **Bank transfer** at checkout, sign in as **Staff** at `logstaff.html`, and process it in the **Payments** tab.
3. On `artist.html`, request Artist or Label access. Approve it in the staff **Verify privileges** tab, then submit a song and review it as staff.
4. Sign in as **Manager** at `logstaff.html` to open `reports.html`.

Staff sign-in is simulated, so any ID and password works.

## Add your own covers

Put images named `cover1.jpg` to `cover8.jpg` in `assets/covers/`. If they are missing, coloured placeholders are drawn automatically.

## Tech

Plain HTML, CSS and JavaScript, plus [Three.js](https://threejs.org/) for the home-page hero. Shared styles are in `style.css`, and the page logic is in `pages.js` and `flows.js`.

## Credits

- The scroll-driven "ribbon of cards lands in a grid" hero was **inspired by** a third-party portfolio page design. See [NOTICE](NOTICE).
- Case study and brief: Asia Pacific University, AAPP017-4-1 Systems Analysis and Design.
- Parts of the code were written with AI assistance and reviewed by the author, as declared in the assignment's AI usage log.

## Team

Add your group members here.

## License

Licensed under the [Apache License 2.0](LICENSE).
