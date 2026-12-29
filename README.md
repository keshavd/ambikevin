# AmbiKevin guest information

The Vite site stays on GitHub Pages. Without a configured endpoint, visitors see the original invitation. The public URL is bundled at build time. Never put credentials in Vite variables.

## Deploy the form handler

1. With an account that can edit the [wedding form](https://docs.google.com/forms/d/1urJKR9hlfXNje7kV_i8SZR1jZzfe0dRkEBZf-swS4Cg/edit), open **More → Apps Script** in the form editor. Replace Code.gs with [the handler](apps-script/Code.gs) and save.
2. Verify the form accepts responses. In **Responses**, link a spreadsheet if desired. Keep the form and spreadsheet editor permissions private. The script uses the owner's Forms permissions and writes native responses. It does not write spreadsheet rows separately.
3. Choose **Deploy → New deployment → Web app**. Execute as **Me**, allow **Anyone** (including signed-out guests), authorize Forms access, and copy the deployed URL ending in `/exec`. If organizational policy prevents anonymous deployment, stop before enabling the feature. For updates, edit the deployment and select a new version.
4. Set `VITE_GUEST_SCRIPT_URL=https://script.google.com/macros/s/DEPLOYMENT_ID/exec` in `wedding-envelope/.env.local`. Run the live checks below before merging. The GitHub Pages build reads the public web app URL from `wedding-envelope/.env.production`. Update that file if the deployment URL changes. An empty value disables the feature.

## Local verification

Use Node 22 and Chrome. From the repository root run `node tests/script.mjs`. For the simulated browser flow, start Vite in one terminal with a placeholder URL.

```sh
cd wedding-envelope
npm ci
VITE_GUEST_SCRIPT_URL=https://script.google.com/macros/s/local/exec npm run dev -- --host 127.0.0.1
```

In a second terminal at the repository root run the following. The browser test intercepts script.google.com, runs Code.gs with in-memory Google services and simulates a lost acknowledgement. It expects port 5173.

```sh
npm install --prefix tests --no-save --package-lock=false playwright-core
node tests/guest-flow.mjs
```

## Live checks required before merging

Stop the placeholder server. From wedding-envelope with the real .env.local, run `npm run build -- --base=./` and `npx vite preview --host 127.0.0.1`. Open the preview signed out on desktop and at phone width.

- Check the envelope, music, calendar links and invitation. Open the details, enter synthetic data, collapse and reopen. Verify required fields and optional partner controls.
- With the owner's permission, submit a clearly labelled synthetic test without a partner. Check the confirmation, one native response and one Sheet row if linked. Verify address, ZIP and title values. Repeat with a partner and distinct test data. Check the different Mrs/Mrs. and Miss/Miss. choices.
- Test offline failure, preserved inputs and retry. Double-click and confirm only one response. Remove test records from Forms and Sheets separately with owner permission.
- After deploying, check the public site loads the button and opens the form.

## Transport and limits

The browser sends a JSON string as a simple text/plain POST without custom headers or cookies. Fetch follows Google's ContentService redirect. Only readable JSON with a matching random request ID and explicit success can show thanks. A login page, timeout, CORS error or unexpected reply leaves the form available for retry. If the redirect cannot be read in a signed-out browser, check anonymous access and deployment version before release. Never use opaque no-cors responses as proof of delivery.

Under a script lock the handler checks the last 30 minutes of native responses for identical trimmed answers before calling submit(). This also covers retries after a lost reply. Changed answers or retries outside that window can create another response. The handler logs no guest data and returns no answers. The endpoint is public and subject to Apps Script quotas. Validation and duplicate checks do not prevent deliberate spam. Disable the deployment when collection ends.

Code.gs uses item IDs from the published form. Both title questions are lists. Recheck IDs and choices if questions are recreated.
