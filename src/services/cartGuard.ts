// Lets the top bar warn before logging out while the billing screen has items in the cart.
let cartItemCount = 0;

export const cartGuard = {
  setCount(count: number) {
    cartItemCount = count;
  },
  getCount() {
    return cartItemCount;
  },
};
