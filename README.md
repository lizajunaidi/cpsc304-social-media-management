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

> Then just log in using your own cwl and password (not the oracle one)

> `server-tunnel` is not part of the normal local setup on any platform. It is only for the optional case where you run the Node server on `remote.students.cs.ubc.ca` and want to forward that remote port back to your machine.

4. **Start application:**
   
   - **Windows:** `.\local-start.cmd`
   - **Mac/WSL/Linux:** `./local-start.sh`

5. **Open:** http://localhost:65535

### ER Diagram
![er_diagram](frontend/images/er_diagram.png)
