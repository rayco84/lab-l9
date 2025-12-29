import express, { Request, Response, NextFunction, RequestHandler } from 'express'
import bodyParser from 'body-parser'
import dotenv from 'dotenv'
import { Setup, sdk } from '@bsv/wallet-toolbox'
import { createAuthMiddleware, AuthRequest } from '@bsv/auth-express-middleware'
import { PubKeyHex, VerifiableCertificate } from '@bsv/sdk'

dotenv.config()

type CertificateMap = Record<PubKeyHex, VerifiableCertificate[]>
const CERTIFICATES_RECEIVED: CertificateMap = {}

async function init() {
    const app = express();
    const port = parseInt(process.env.HTTP_PORT!, 10)

    app.use(bodyParser.json({ limit: '64mb' }));

// TODO: Instantiate a BSV wallet to manage transactions
// Hint: Use PrivateKey.fromHex with the key '055d459c8d7cba2f8d22155093beb97848cf6b903f3af0a3c4eb45bac2dc236e' and create a Wallet instance
// Note: In production, load the key from a .env file using dotenv

const wallet = await Setup.createWalletClientNoEnv({
    rootKeyHex: process.env.SERVER_PRIVATE_KEY!,
    chain: 'main' as sdk.Chain
})

// TODO: Configure the Auth middleware
// Hint: Use createAuthMiddleware with the wallet and set allowUnauthenticated to false
                // const authMiddleware = createAuthMiddleware({
                //     wallet: wallet as any,
                //     allowUnauthenticated: false
                // })
  app.use(createAuthMiddleware({
    wallet,
    allowUnauthenticated: true,
    logger: console,
    logLevel: 'debug',
    certificatesToRequest: {
      certifiers: [process.env.CERTIFIER_IDENTITY_KEY!],
      types: {
        [process.env.CERTIFICATE_TYPE_ID!]: ['cool']
      }
    },
    onCertificatesReceived: (
      senderPublicKey: string,
      certs: VerifiableCertificate[],
      req: AuthRequest,
      res: Response,
      next: NextFunction
    ) => {
      console.log('CERTS RECEIVED from', senderPublicKey, certs)
      if (!CERTIFICATES_RECEIVED[senderPublicKey]) {
        CERTIFICATES_RECEIVED[senderPublicKey] = []
      }
      CERTIFICATES_RECEIVED[senderPublicKey].push(...certs)
      next() // proceed after storing certificates
    }
  }))
// TODO: Enable CORS for frontend-backend communication
// Hint: Add middleware to set Access-Control-Allow-* headers (Origin, Headers, Methods, Expose-Headers, Private-Network) and handle OPTIONS requests with a 200 status
const corsMiddleware = (req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Headers', '*')
    res.setHeader('Access-Control-Allow-Methods', '*')
    res.setHeader('Access-Control-Expose-Headers', '*')
    res.setHeader('Access-Control-Allow-Private-Network', 'true')
    if (req.method === 'OPTIONS') {
        return res.status(200).end()
    }
    next()
}

// TODO: Apply the auth middleware to all routes
// Hint: Use app.use() with the authMiddleware
app.use(corsMiddleware)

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
app.listen(port, () => {
    console.log(`authServer is running on port 3000 http://localhost:${port}`)
    })
}
init().catch(err => {
  console.error('Failed to initialize server:', err)
})