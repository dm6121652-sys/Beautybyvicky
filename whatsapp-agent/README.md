# Beauty by Vicky WhatsApp Agent

This folder contains the setup notes for Vicky's customer-facing WhatsApp assistant. Its deployed webhook lives in `supabase/functions/whatsapp-agent`.

## What the agent does

- Welcomes new WhatsApp messages.
- Shares the live services and their published price labels.
- Explains Home Service and the current add-on fee.
- Sends customers to the website booking form.
- Offers a human handoff to Vicky.
- Records inbound and outbound agent messages for later review.

## What it does not do

- Confirm bookings or availability.
- Take payment or request bank/card details.
- Send mass campaigns.
- Share client information with another customer.

## Deploy checklist

1. Run the WhatsApp agent SQL section in `db/setup.sql`.
2. In Supabase Edge Function secrets, add:

   - `WHATSAPP_VERIFY_TOKEN` — a long random phrase you choose.
   - `WHATSAPP_APP_SECRET` — from Meta App Dashboard > App Settings > Basic.
   - `WHATSAPP_ACCESS_TOKEN` — a permanent/system-user WhatsApp Cloud API token.
   - `WHATSAPP_PHONE_NUMBER_ID` — from Meta WhatsApp API Setup.
   - `WEBSITE_URL` — the public website URL, for example `https://beautybyvicky.com`.

3. Deploy with:

   ```bash
   supabase functions deploy whatsapp-agent --no-verify-jwt
   ```

4. In Meta App Dashboard > WhatsApp > Configuration, set the callback URL to:

   ```text
   https://YOUR_PROJECT_REF.supabase.co/functions/v1/whatsapp-agent
   ```

5. Use the same `WHATSAPP_VERIFY_TOKEN` in Meta, then subscribe to the `messages` webhook field.

## Optional AI replies

The base agent works without AI. If you want more natural replies, also add `OPENAI_API_KEY` and `OPENAI_MODEL` as Edge Function secrets. The model is never hard-coded; choose the model in Supabase Secrets.

Always keep the safety rules in the function: AI must hand booking confirmation, payment, and unusual requests to Vicky.
