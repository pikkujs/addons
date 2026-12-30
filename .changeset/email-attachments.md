---
'@pikku/addon-resend': patch
'@pikku/addon-sendgrid': patch
'@pikku/addon-mandrill': patch
'@pikku/addon-email-send': patch
'@pikku/addon-gmail': patch
---

`send()` no longer drops attachments. SendGrid also takes `Name <address>` and every reply-to address, Mandrill sends the reply-to address, and Gmail encodes names and subjects in other alphabets.
