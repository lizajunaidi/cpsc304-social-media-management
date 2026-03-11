#!/bin/bash

# Change to the directory where the script is located
cd "$(dirname "$0")"

INSTALL_DIR="$HOME/instantclient_21_15"
ZIP_FILE="$HOME/instantclient-basic-linux.x64-21.15.0.0.0dbru.zip"
DOWNLOAD_URL="https://download.oracle.com/otn_software/linux/instantclient/2115000/instantclient-basic-linux.x64-21.15.0.0.0dbru.zip"

echo "Oracle Instant Client Setup for Linux/WSL"
echo "=========================================="

# Check if Instant Client is already installed
if [ -d "$INSTALL_DIR" ]; then
    echo "Oracle Instant Client already installed at: $INSTALL_DIR"
    oraclePath="$INSTALL_DIR"
else
    echo "Oracle Instant Client not found. Installing..."
    
    # Check if zip file already exists
    if [ ! -f "$ZIP_FILE" ]; then
        echo "Downloading Oracle Instant Client..."
        wget -O "$ZIP_FILE" "$DOWNLOAD_URL"
        
        if [ $? -ne 0 ]; then
            echo "ERROR: Failed to download Oracle Instant Client."
            exit 1
        fi
    else
        echo "Using existing zip file: $ZIP_FILE"
    fi
    
    # Extract the zip file
    echo "Extracting Oracle Instant Client..."
    cd "$HOME"
    unzip -q "$ZIP_FILE"
    
    if [ $? -ne 0 ]; then
        echo "ERROR: Failed to extract Oracle Instant Client."
        exit 1
    fi
    
    # Clean up zip file
    rm "$ZIP_FILE"
    
    echo "Oracle Instant Client installed successfully at: $INSTALL_DIR"
    oraclePath="$INSTALL_DIR"
fi

# Navigate back to script directory
cd "$(dirname "$0")"

# Construct the local start script for Linux/WSL
(
echo '#!/bin/bash'
echo
echo '# Change to the directory where the script is located'
echo 'cd "$(dirname "$0")"'
echo
echo "# Configure the oracle instant client env variable for Linux"
echo "export LD_LIBRARY_PATH=$oraclePath:\$LD_LIBRARY_PATH"
echo
echo "# Start Node application"
echo "exec node server.js"
) > ../../local-start.sh

# Change the permissions of the script to make it executable
chmod +x ../../local-start.sh
echo "--------------------------------------------------------------------------"
echo "Setup complete!"
echo "Instant Client location: $oraclePath"
echo "Run './local-start.sh' in your project folder to start your Node.js application."
echo "--------------------------------------------------------------------------"

exit 0
