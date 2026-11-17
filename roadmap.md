# Roadmap

## Security fixes (chosen by owner)
- [x] Gift cards: created unpaid, emailed only after admin confirms payment; balance drops on use
- [x] Emails: order/gift card emails only for real orders/cards in the database; email sending line locked to the server
- [x] Order total: computed on the server from store prices, not from the browser
- [x] Turn off old Tranzila and Grow payment services

## Security fixes — round 2 (all remaining findings)
- [x] Admin tools verify the real session + admin role
- [x] No automatic admin by signup email
- [x] Club discount / join / saved details only for signed-in confirmed email (owner chose this)
- [x] Newsletter: no direct inserts, no "already subscribed" leak; no emails in auth logs
- [x] Card decrypt password moved to a project secret
- [x] Feedback / install forms bounded; giveaway direct inserts closed; leaked-password check on
