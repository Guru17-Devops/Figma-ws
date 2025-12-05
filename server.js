const express = require("express");
const axios = require("axios");
const { execSync } = require("child_process");
const fs = require("fs");

const app = express();
app.use(express.json());

app.post("/webhook", async (req, res) => {
    try {
        console.log("Webhook Received:", req.body);

        const figmaFileId = req.body.file_key;
        const tokenUrl = `https://api.figma.com/v1/files/${figmaFileId}`;

        // 1. GET FIGMA FILE JSON
        const response = await axios.get(tokenUrl, {
            headers: {
                "X-Figma-Token": process.env.FIGMA_PERSONAL_TOKEN
            }
        });

        const tokens = response.data; // TODO: Custom extraction here

        // 2. Save tokens locally
        fs.writeFileSync("tokens.json", JSON.stringify(tokens, null, 2));

        // 3. Clone & update Azure DevOps Repo
        execSync(`
            git config --global user.email "webhook@figma.com"
            git config --global user.name "Figma Automation"
            git clone https://${process.env.AZURE_PAT}@dev.azure.com/${process.env.AZURE_ORG}/${process.env.AZURE_PROJECT}/_git/${process.env.TOKEN_REPO} repo
            cd repo
            cp ../tokens.json tokens/
            git add .
            git commit -m "Auto-update tokens from Figma Webhook"
            git push
        `);

        res.status(200).send("Success");

    } catch (error) {
        console.error("Error:", error);
        res.status(500).send("Error processing webhook");
    }
});

app.listen(3000, () => console.log("Server running on port 3000"));
