# Word Battle

## Run in a browser for testing

1. Copy `frontend\.env.example` to `frontend\.env` and leave `VITE_IN_TELEGRAM=false`. Vite does not load `.env.example` itself.
2. Copy `backend\.env.example` to `backend\.env` and leave `IN_TELEGRAM=false`. The browser uses a development-only "Demo Player" profile; it is not saved as a Telegram user.
3. In a terminal, start the backend:

   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   python app.py
   ```

4. In a second terminal, start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

5. Open the Vite URL printed in the terminal (normally `http://localhost:5173`). In development, dictionary requests and multiplayer sockets are proxied to the local backend on port `5000`.

## Launch as a Telegram Mini App using ngrok

Telegram must be able to reach the frontend over public HTTPS. The Vite development server proxies dictionary requests and multiplayer sockets to the local backend, so one frontend tunnel is enough while developing.

1. Create a bot with [@BotFather](https://t.me/BotFather), create/configure its Mini App, and set its Web App URL to the public frontend ngrok URL.
2. Copy `backend\.env.example` to `backend\.env`; set `IN_TELEGRAM=true` and `TELEGRAM_BOT_TOKEN` to the bot token from BotFather.
3. Copy `frontend\.env.example` to `frontend\.env`; set `VITE_IN_TELEGRAM=true` and `VITE_BOT_USERNAME` to the bot username without `@`. Leave `VITE_API_URL` unset while using the Vite development server.
4. Start the backend and frontend using the commands above. Run ngrok in another terminal:

   ```powershell
   ngrok http 5173
   ```

5. Use the `https://` URL from the tunnel as the Mini App URL in BotFather.
6. Restart Vite after changing its `.env` file, then open the Mini App from the bot in Telegram.

On the first authenticated Mini App connection, the backend creates or updates the user's Telegram profile in `backend\telegram_users.sqlite3`. It stores the Telegram profile fields provided to the Mini App (ID, name, username, language, profile flags, and photo URL); Telegram does not provide a phone number or email address to the app through this profile. Set `USER_DATABASE_PATH` in `backend\.env` to use a different SQLite file.

To view saved profiles in VS Code without installing an extension, press `Ctrl+Shift+P`, run **Tasks: Run Task**, and choose **Show Telegram users**. The task prints the records in the integrated terminal.

Room links created by the app open the Mini App with a `join_...` start parameter and automatically join that room after the socket connects. On the room-created screen, **Share with Telegram** opens Telegram's built-in chat picker with the invite ready to send; the app does not directly access your Telegram contacts. For local browser testing, append `?startapp=join_ABC123` to the Vite URL to try the same join flow.

Keep the backend running while the Mini App is in use. If ngrok assigns a new URL, update the BotFather Mini App URL. For a deployed frontend that does not use the Vite development proxy, set `VITE_API_URL` to the public HTTPS backend URL. In Telegram mode, the backend rejects socket connections that do not include valid Telegram Web App init data.

## AdsGram rewarded ads

The frontend loads the AdsGram SDK and uses Reward block `65798` on the local and online result screens. Players can choose to watch an ad to play another local match or return home to find another online match. The replay/continue action is granted only after the rewarded ad finishes.

## Deploy on Render

### Backend Web Service

- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `python app.py`
- Set `PORT` is not required; Render injects it automatically.
- Set `IN_TELEGRAM=true` for the Telegram Mini App or `false` for a browser-only deployment.
- Set `TELEGRAM_BOT_TOKEN=<YOUR_TELEGRAM_BOT_TOKEN>`.
- Set `SECRET_KEY=<YOUR_LONG_RANDOM_SECRET>`.
- Set `USER_DATABASE_PATH=/var/data/telegram_users.sqlite3`.
- If SQLite persistence is required, mount a Render disk at `/var/data`.
- Leave `REDIS_URL=<REDIS_CONNECTION_URL_OR_LEAVE_UNSET>` and
  `DATABASE_URL=<DATABASE_CONNECTION_URL_OR_LEAVE_UNSET>` unset unless the
  application is updated to use them.

The deployed backend URL should look like:

`https://<YOUR-BACKEND-SERVICE>.onrender.com`

### Frontend Static Site

- Root directory: `frontend`
- Build command: `npm ci && npm run build`
- Publish directory: `dist`
- Set `VITE_IN_TELEGRAM=<true_FOR_TELEGRAM_OR_false_FOR_BROWSER>`.
- Set `VITE_API_URL=https://<YOUR-BACKEND-SERVICE>.onrender.com`.
- Set `VITE_BOT_USERNAME=<YOUR_BOT_USERNAME_WITHOUT_@>`.

The deployed frontend URL should look like:

`https://<YOUR-FRONTEND-SITE>.onrender.app`

Vite environment variables are embedded at build time, so rebuild the Static
Site after changing any `VITE_*` value. For Telegram mode, use the public
frontend URL as the BotFather Mini App URL.
