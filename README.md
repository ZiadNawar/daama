<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/wordmark-dark.svg">
    <img src="assets/brand/wordmark-light.svg" alt="Daama" width="216" height="72">
  </picture>
</h1>

Daama is a self-hosted patient directory with a local calendar. Register a patient with their personal, contact, emergency-contact, and insurance details, plus medical history, vitals, and visit history; find them by name, ID, email, or phone; open or edit their record; and book appointments on the day, week, or month calendar (overlapping appointments for the same doctor or chair are rejected). Document, media, and call-history entries are stored as data only — Daama uploads no files and connects to no external service. Each installation starts with an empty database.

## Run Daama

You need Docker with Compose v2 or newer. Download this repository or clone it with `git clone https://github.com/ZiadNawar/daama.git`, then open the project directory.

1. Create `.env` with generated passwords by running the setup script for your system — `.\setup.ps1` on Windows or `./setup.sh` on macOS/Linux. It prints the staff login once; keep `.env` private. To configure passwords yourself instead, copy `.env.example` to `.env` and fill in the three password fields with different passwords from your password manager (staff password at least 16 ASCII characters, single-quoted to preserve characters such as `$`).
2. Build and start the services (the setup script already does this for you):

   ```sh
   docker compose up --build -d --wait
   ```

3. Open **http://localhost:8080** on the Docker host. At the browser sign-in prompt, enter the staff username and password from `.env`.
4. Choose **Add patient**, enter a name, and choose **Save patient**. Email, phone, and age are optional. Reload the page or search for the patient to open their record.

An installation serves one practice with one configured staff login. Only the web service publishes a port, bound to loopback. For access from other devices, put an HTTPS reverse proxy on the host in front of `127.0.0.1:8080`. Use HTTPS for remote access because the browser sends HTTP Basic credentials with API requests. Set `DAAMA_PORT` in `.env` to change the loopback port.

## Services and storage

| Service | Image | Responsibility |
| --- | --- | --- |
| `web` | Nginx with the built React app | Serves the directory and forwards same-origin API requests. |
| `api` | Python with FastAPI | Authenticates staff, validates registrations, and calls the patient store. |
| `db` | PostgreSQL 17 Alpine | Stores patient records in the Compose volume named `patients`. The API uses a separate database role. |

Use `docker compose ps` to check service health. Stop with `docker compose down` and restart with `docker compose up -d --wait` from the same directory. The named volume retains registrations. Adding `--volumes` to the down command deletes the database, so keep a database backup when records matter. PostgreSQL applies its initial credentials when the volume is first created. For an existing volume, rotate the database role password in PostgreSQL when updating its password in `.env`.

## Connect another database

The API uses the [PatientStore contract](api/patient_store.py). A store initializes its schema, checks readiness, lists patients, and registers a patient under a caller-supplied UUID. Repeating the same registration with the same UUID returns the existing record. Reusing the ID with different details returns a conflict. The bundled implementation uses [PostgreSQL](api/postgres_store.py).

- **Existing PostgreSQL server.** Set `DAAMA_PGHOST`, `DAAMA_PGPORT`, `DAAMA_PGDATABASE`, `DAAMA_PGUSER`, and `DAAMA_DB_PASSWORD` in `.env`. Give the application role a dedicated schema on its search path and permission to create tables there. Start only the web and API services with `docker compose -f compose.yaml up --build -d --wait`. The default `compose.override.yaml` adds the bundled database when you run Compose without an explicit file.
- **Small single-practice install (bundled SQLite).** Set `DAAMA_STORE_FACTORY=sqlite_store:create_store` and `DAAMA_SQLITE_PATH=/data/patients.sqlite3`, mount a named volume at `/data` on the API service in your Compose file, and start only the web and API services as above. No separate database container runs. The bundled [SQLite adapter](api/sqlite_store.py) implements the same contract as PostgreSQL.
- **Another database engine.** Package your adapter and its driver in the API image, expose a factory returning a `PatientStore`, and set `DAAMA_STORE_FACTORY` to `module:factory`. Supply the adapter’s own connection settings to the API service in your Compose file. The HTTP routes and browser client use the same contract with every adapter; nothing in the API or browser talks to a database directly.

Every adapter must honour the same contract: identical registration retries return the existing record, and reusing an ID with different details is a conflict.

For help, include the failing step and the output of `docker compose ps`. Keep patient details and credentials out of public issues. [Open an issue](https://github.com/ZiadNawar/daama/issues)
