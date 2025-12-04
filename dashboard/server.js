const { createServer } = require('https');
const { parse } = require('url');
const next = require('next');
const fs = require('fs');
const path = require('path');

const dev = process.env.NODE_ENV !== 'production';
const hostname = (process.env.SERVER_HOST || '0.0.0.0').trim();
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const certsDir = path.join(__dirname, '../certs');
const keyPath = path.join(certsDir, 'key.pem');
const certPath = path.join(certsDir, 'cert.pem');

if (!fs.existsSync(keyPath) || !fs.existsSync(certPath)) {
    console.error('❌ SSL certificates not found in ../certs/');
    console.error('   Please run start_depsafe.bat or generate_certs.py first.');
    process.exit(1);
}

const httpsOptions = {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
};

app.prepare().then(() => {
    createServer(httpsOptions, (req, res) => {
        const parsedUrl = parse(req.url, true);
        handle(req, res, parsedUrl);
    }).listen(port, hostname, (err) => {
        if (err) throw err;

        // Clear console to match Next.js behavior roughly
        // console.clear(); 

        console.log(`
> 🚀 DepSafe Dashboard ready on HTTPS
> 
> 🟢 Local:   https://localhost:${port}
> 🟢 Network: https://${hostname === '0.0.0.0' ? '[::1]' : hostname}:${port}
> 
> Note: If Network shows [::1], it is accessible via your LAN IP as well.
`);
    });
});
