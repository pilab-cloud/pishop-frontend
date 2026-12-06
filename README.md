# 🛍️ PiShop - Modern E-commerce Storefront

PiShop is a high-performance, cacheable e-commerce storefront built with modern web technologies. It provides a seamless shopping experience while maintaining optimal performance through advanced caching strategies.

## ✨ Features

- 🚀 **Lightning Fast Performance**
  - Server-side rendering for optimal initial load
  - Advanced caching strategies
  - Optimized asset delivery
  - Progressive Web App (PWA) capabilities

- 🎨 **Modern UI/UX**
  - Responsive design for all devices
  - Smooth animations and transitions
  - Intuitive navigation
  - Accessible interface

- 🔄 **Real-time Updates**
  - Live inventory tracking
  - Dynamic pricing
  - Instant order status updates

- 🔒 **Secure & Reliable**
  - HTTPS by default
  - Secure payment processing
  - Data encryption
  - Regular security updates

## 🏗️ Architecture

PiShop consists of two main components:

1. **Frontend Storefront** (`pishop`)
   - Next.js-based web application
   - Optimized for performance and SEO
   - Implements advanced caching strategies

2. **Backend API** (`pishop-api`)
   - RESTful API service
   - Handles business logic and data management
   - Provides real-time data updates

## 🚀 Getting Started

### Prerequisites

- Node.js 22.x or later
- Docker and Docker Compose
- Kubernetes cluster (for production deployment)

### Local Development

1. Clone the repository:
   ```bash
   git clone https://github.com/pilab-dev/pishop-frontend.git pishop
   cd pishop
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env.local
   ```

4. Start the development server:
   ```bash
   pnpm dev
   ```

### Docker Deployment

1. Build the image:
   ```bash
   docker build -t ghcr.io/pilab-dev/pishop:latest .
   ```

2. Run with Docker Compose:
   ```bash
   docker-compose up -d
   ```

### Kubernetes Deployment

1. Create the necessary secrets:
   ```bash
   kubectl create secret docker-registry regcred \
     --docker-server=ghcr.io \
     --docker-username=<username> \
     --docker-password=<token>
   ```

2. Apply the Kubernetes configuration:
   ```bash
   kubectl apply -f deployment.yaml
   ```

## 🔧 Configuration

### Environment Variables

- `NEXT_PUBLIC_API_BASE`: API endpoint URL
- `PORT`: Application port (default: 3000)

### Caching Configuration

The application implements several caching strategies:

- **Static Page Caching**: Pre-rendered pages for instant delivery
- **API Response Caching**: Cached API responses for improved performance
- **Asset Caching**: Optimized caching for static assets
- **Service Worker**: Offline capabilities and performance optimization

## 📊 Performance Optimization

- Server-side rendering for optimal initial load
- Image optimization and lazy loading
- Code splitting and tree shaking
- Minified assets and optimized delivery
- CDN integration for global content delivery

## 🔐 Security

- HTTPS enforcement
- Content Security Policy (CSP)
- XSS protection
- CSRF protection
- Rate limiting
- Input validation and sanitization

## 🧪 Testing

### End-to-end checkout

`e2e/complete-order.spec.ts` drives a complete guest order in a real browser:
browse → add to cart → change quantity / remove a line → checkout → shipping
method + pickup point + delivery address → invoicing data → Stripe test-card
payment → order confirmation → order tracking.

Prerequisites:

- `pi-shop-api` running and seeded (products, shipping methods)
- Stripe **test** keys configured on the backend (`STRIPE_ENABLED`, secret +
  publishable key mirrored into the frontend)
- this frontend running (default `http://localhost:3001`)

```bash
pnpm test:e2e:install   # one-off: download Chromium
pnpm dev                # in another terminal
pnpm test:e2e
```

Override the target with `E2E_BASE_URL`. Failures keep a trace and video under
`test-results/`; open them with `npx playwright show-trace <file>`.

### Storefront API access

Browser code never talks to the GraphQL gateway directly. It calls the
same-origin `/api/storefront/graphql` route, which forwards to
`GRAPHQL_UPSTREAM_URL` (defaults to `NEXT_PUBLIC_GRAPHQL_URL`) and attaches the
httpOnly access token. Server components call the gateway directly.

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- Powered by [Traefik](https://traefik.io/) for ingress
- Secured with [Let's Encrypt](https://letsencrypt.org/)
- Hosted on [Kubernetes](https://kubernetes.io/)

---

Made with ❤️ by the Progressive Innovation LAB Team
