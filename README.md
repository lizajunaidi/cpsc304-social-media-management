# team_31

## How to Run

1. **SSH into the UBC CS undergrad remote server:**

   ```bash
   ssh <your-cwl>@remote.students.cs.ubc.ca
   ```

2. **Move to your repo on the remote server.** If you have not copied it there yet, clone it first:

   ```bash
   cd <path-to-your-repo>
   ```

   or

   ```bash
   git clone <your-repo-url>
   cd team_31
   ```

3. **Start the project on the remote server:**

   ```bash
   ./remote-start.sh
   ```

   > [!IMPORTANT]
   > Remember the **port number** printed by this command. You will need it when setting up the tunnel on your local machine.

4. **Go back to your local machine and start the server tunnel script for your OS:**

   - **macOS:** Run:

     ```bash
     ./scripts/mac/server-tunnel.sh
     ```

   - **Windows:** Run:

     ```bat
     .\scripts\win\server-tunnel.cmd
     ```

   > [!IMPORTANT]
   > After you run the command, the script will ask for a port number. Enter the same **port number** you recorded in step 3.

5. **After the tunnel script starts,** look for a link like **`http://localhost:<port #>`** in the output and open it in your browser.
