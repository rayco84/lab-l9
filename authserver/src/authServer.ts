import express, { Request, Response, NextFunction, RequestHandler } from 'express'
import bodyParser from 'body-parser'
import dotenv from 'dotenv'
import { Setup, sdk } from '@bsv/wallet-toolbox'
import { createAuthMiddleware, AuthRequest } from '@bsv/auth-express-middleware'
import { PubKeyHex, VerifiableCertificate, PrivateKey, ProtoWallet } from '@bsv/sdk'

dotenv.config()

const app = express();
app.use(bodyParser.json());

// TODO: Instantiate a BSV wallet to manage transactions
// Hint: Use PrivateKey.fromHex with the key '055d459c8d7cba2f8d22155093beb97848cf6b903f3af0a3c4eb45bac2dc236e' and create a Wallet instance
// Note: In production, load the key from a .env file using dotenv
const wallet = new ProtoWallet(PrivateKey.fromHex(process.env.SERVER_PRIVATE_KEY!))


// TODO: Configure the Auth middleware
// Hint: Use createAuthMiddleware with the wallet and set allowUnauthenticated to false
const authMiddleware = createAuthMiddleware({
    wallet: wallet as any,
    allowUnauthenticated: false
})

// TODO: Enable CORS for frontend-backend communication
// Hint: Add middleware to set Access-Control-Allow-* headers (Origin, Headers, Methods, Expose-Headers, Private-Network) and handle OPTIONS requests with a 200 status
app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Headers', '*')
    res.setHeader('Access-Control-Allow-Methods', '*')
    res.setHeader('Access-Control-Expose-Headers', '*')
    res.setHeader('Access-Control-Allow-Private-Network', 'true')
    if (req.method === 'OPTIONS') {
        return res.status(200).end()
    }
    next()
})

// TODO: Apply the auth middleware to all routes
// Hint: Use app.use() with the authMiddleware
app.use(authMiddleware)

// TODO: Configure a non-protected route
// Hint: Create a GET route for '/' that sends a "Hello, world!" response
app.get('/', (req: Request, res: Response) => {
    res.send('Hello, world!')
})

// TODO: Configure a protected route
// Hint: Create a GET route for '/protected' that sends a greeting with req.auth.identityKey if authenticated, or a 401 "Unauthorized" response
app.get('/protected', (req: Request, res: Response) => {
    const authReq = req as AuthRequest
    if (authReq.auth && authReq.auth.identityKey !== 'unknown') {
        res.send(`Hello, authenticated peer with public key: ${authReq.auth.identityKey}`)
    }   else {
        res.status(401).send('Unauthorized')
    }
})

// TODO: Start the server on port 3000
// Hint: Use app.listen() and log "Server is running on port 3000"
app.listen(3000, () => {
    console.log('Server is running on port 3000')
})