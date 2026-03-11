#!/bin/bash

# Change to the directory where the script is located
cd "$(dirname "$0")"

# Configure the oracle instant client env variable for Linux
export LD_LIBRARY_PATH=/home/vvict/instantclient_21_15:$LD_LIBRARY_PATH

# Start Node application
exec node server.js
