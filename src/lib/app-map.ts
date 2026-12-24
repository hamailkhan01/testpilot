/**
 * What TestPilot knows about the app under test (DemoShop): pages, fields, buttons and test ids.
 * For another app you would describe its screens here (or let the AI mode read them).
 */
export const APP_MAP = {
  pages: { products: "/sandbox", login: "/sandbox/login", cart: "/sandbox/cart", checkout: "/sandbox/checkout" } as Record<string, string>,
  pageWords: {
    login: ["login", "log in", "sign in", "signin"],
    products: ["products", "product list", "shop", "home", "store", "catalog", "catalogue"],
    cart: ["cart", "basket", "bag"],
    checkout: ["checkout", "check out", "payment"],
  } as Record<string, string[]>,
  products: ["Trail Backpack", "Water Bottle", "Headlamp", "Rain Jacket"],
  fields: ["Email", "Password", "Discount code"],
  user: { email: "demo@shop.test", password: "demo1234", name: "Demo" },
  messages: {
    loggedIn: "Welcome back, Demo",
    wrongLogin: "Wrong email or password",
    emailRequired: "Email is required",
    invalidCode: "Invalid discount code",
    emptyCart: "Your cart is empty",
    needLogin: "Log in to check out",
    orderConfirmed: "Order confirmed",
  },
  testIds: { cartTotal: "cart-total", cartSubtotal: "cart-subtotal", cartCount: "cart-count", checkoutTotal: "checkout-total", orderNumber: "order-number" },
  readySelector: "html[data-ready='1']",
};
