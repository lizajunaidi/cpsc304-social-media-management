# team_31
Liza, Victor, Linda

## Quick Start

### Prerequisites
- Node.js (v14+)
- Oracle Instant Client
- SSH access to UBC CS Oracle database

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Oracle Instant Client:**
   
   Choose your platform:
   - **Windows:** `.\scripts\win\instantclient-setup.cmd`
   - **Mac:** `./scripts/mac/instantclient-setup.sh`
   - **WSL/Linux:** `./scripts/wsl/instantclient-setup.sh`

3. **Start database tunnel** (separate terminal, keep running):
   
   - **Windows:** `.\scripts\win\db-tunnel.cmd`
   - **Mac:** `./scripts/mac/db-tunnel.sh`
   - **WSL/Linux:** `./scripts/wsl/db-tunnel.sh`

4. **Start application:**
   
   - **Windows:** `.\local-start.cmd`
   - **Mac/WSL/Linux:** `./local-start.sh`

5. **Open:** http://localhost:65535

### Optional: Run the App on `remote.students.cs.ubc.ca`

If you want to run the Node server on the CS remote server instead of locally:

1. **Copy the project to the remote server.**

   You can either upload the project with `scp`, or SSH into `remote.students.cs.ubc.ca` and use `git clone` / `git pull`.

2. **SSH into the remote server and go to the project directory.**

3. **Create a `.env` file on the remote server if needed.**

   ```bash
   touch .env
   nano .env
   ```

   Set at least your Oracle credentials in `.env`. The `remote-start.sh` script will update `ORACLE_HOST`, `ORACLE_PORT`, and `PORT` for the remote environment.

4. **Start the app on the remote server.**

   ```bash
   ./remote-start.sh
   ```

   Keep that terminal running. When the server starts, it will print:
   ```text
   Example app listening on port <port-number>!
   ```

   Note that port number.

5. **From your local machine, start a tunnel to the remote server.**

   Use the tunnel command that matches your local machine:
   - **Windows:** `.\scripts\win\server-tunnel.cmd`
   - **Mac:** `./scripts/mac/server-tunnel.sh`
   - **WSL/Linux:** `ssh -L <local-port>:localhost:<remote-port> <your-cwl>@remote.students.cs.ubc.ca`

   If you use the script, enter the remote port from step 4 when prompted.

6. **Open the local URL shown by the tunnel command.**

   The tunnel script will print a local URL such as `http://localhost:<local-port>`. Open that in your browser.

### ER Diagram
![er_diagram](frontend/images/er_diagram.png)
