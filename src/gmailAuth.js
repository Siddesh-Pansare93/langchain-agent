import {google} from 'googleapis';
import readline from 'node:readline/promises';
import fs from 'fs';
import path from 'path';



const authorize = async () => {

    const tokenPath = path.join(process.cwd(), 'token.json');
    if (fs.existsSync(tokenPath)) {
        const tokenData = fs.readFileSync(tokenPath, 'utf-8');
        const tokens = JSON.parse(tokenData);   
        oauth2Client.setCredentials(tokens);
        return oauth2Client;
    }

    const scopes = [
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/gmail.send',
    ];


    const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID || "",
        process.env.GOOGLE_CLIENT_SECRET || ""  ,
        process.env.GOOGLE_REDIRECT_URI ?? ""
    );

    const auth_url = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: scopes,
    });

    console.log('Authorize this app by visiting this url:', auth_url);

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    const code = await rl.question('Enter the code from that page here: ');
    rl.close();

    const tokenResponse = await oauth2Client.getToken(code);

    oauth2Client.setCredentials(tokenResponse.tokens);
    fs.writeFileSync(tokenPath , JSON.stringify(tokenResponse.tokens));
    console.log('Token stored to', tokenPath);

    return oauth2Client;

}

authorize().then(client => {
    console.log('Gmail client authorized successfully.');
}).catch(err => {
    console.error('Error authorizing Gmail client:', err);
});


export { authorize };


