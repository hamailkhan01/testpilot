export const EXAMPLES = [
  {
    name: "Checkout with a discount",
    story: `Checkout with a discount code
As a shopper, I log in with valid details, add the Trail Backpack to my cart, apply the code SAVE10 and see a total of $81.00. Then I check out and place the order, and I see the order confirmation.`,
  },
  {
    name: "Login (Given/When/Then)",
    story: `Given I am on the login page
When I enter "demo@shop.test" into the Email field
And I enter "demo1234" into the Password field
And I click the "Log in" button
Then I should be on the products page
And I should see "Welcome back, Demo"`,
  },
  {
    name: "Cart basics",
    story: `Cart basics
Add the Water Bottle to the cart twice. The cart shows 2 items. The subtotal is $50. Remove the Water Bottle. The cart is empty.`,
  },
];

export const BUGS = [
  { id: "none", label: "No bug (app works)" },
  { id: "discount", label: "Bug: discount code accepted but not subtracted" },
  { id: "login", label: "Bug: any password is accepted" },
];
