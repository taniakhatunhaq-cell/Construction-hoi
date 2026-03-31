const EMAILJS_PUBLIC_KEY = "YOUR_PUBLIC_KEY";
const EMAILJS_SERVICE_ID = "YOUR_SERVICE_ID";
const EMAILJS_TEMPLATE_ID = "YOUR_TEMPLATE_ID";
const OWNER_EMAIL = "theconstructiongmail.com";

const STORAGE_KEY = "the-construction-cart-v2";
const AUTO_SLIDE_DELAY = 4500;

const cartButton = document.getElementById("cartButton");
const heroCartBtn = document.getElementById("heroCartBtn");
const cartDrawer = document.getElementById("cartDrawer");
const closeCartButton = document.getElementById("closeCart");
const backdrop = document.getElementById("backdrop");
const cartItemsElement = document.getElementById("cartItems");
const cartCountElement = document.getElementById("cartCount");
const cartItemCountElement = document.getElementById("cartItemCount");
const cartTotalElement = document.getElementById("cartTotal");
const orderForm = document.getElementById("orderForm");
const sendOrderBtn = document.getElementById("sendOrderBtn");
const carousel = document.querySelector(".carousel");

const cart = loadCartFromStorage();

if (
  EMAILJS_PUBLIC_KEY !== "YOUR_PUBLIC_KEY" &&
  window.emailjs &&
  typeof window.emailjs.init === "function"
) {
  window.emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

function loadCartFromStorage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return [];
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (item) =>
        typeof item.name === "string" &&
        typeof item.price === "number" &&
        typeof item.quantity === "number" &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

function saveCartToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
}

function getCartTotals() {
  return cart.reduce(
    (acc, item) => {
      acc.count += item.quantity;
      acc.total += item.quantity * item.price;
      return acc;
    },
    { count: 0, total: 0 }
  );
}

function renderCart() {
  cartItemsElement.innerHTML = "";

  if (cart.length === 0) {
    cartItemsElement.innerHTML = "<li class='cart-item'>Your cart is empty.</li>";
  } else {
    cart.forEach((item) => {
      const li = document.createElement("li");
      li.className = "cart-item";
      li.innerHTML = `
        <div>
          <p class="cart-item__name">${item.name}</p>
          <p class="cart-item__meta">₹${item.price} × ${item.quantity} = ₹${
            item.price * item.quantity
          }</p>
        </div>
        <div class="cart-item__actions">
          <button class="mini-btn" data-action="decrement" data-name="${item.name}" type="button">-</button>
          <button class="mini-btn" data-action="increment" data-name="${item.name}" type="button">+</button>
          <button class="mini-btn mini-btn--remove" data-action="remove" data-name="${
            item.name
          }" type="button">×</button>
        </div>
      `;
      cartItemsElement.appendChild(li);
    });
  }

  const totals = getCartTotals();
  cartCountElement.textContent = String(totals.count);
  cartItemCountElement.textContent = String(totals.count);
  cartTotalElement.textContent = String(totals.total);

  saveCartToStorage();
}

function addItemToCart(product) {
  const existingItem = cart.find((item) => item.name === product.name);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  renderCart();
}

function updateQuantity(productName, mode) {
  const item = cart.find((entry) => entry.name === productName);

  if (!item) {
    return;
  }

  if (mode === "increment") {
    item.quantity += 1;
  }

  if (mode === "decrement") {
    item.quantity -= 1;
  }

  if (item.quantity <= 0 || mode === "remove") {
    const itemIndex = cart.findIndex((entry) => entry.name === productName);
    if (itemIndex >= 0) {
      cart.splice(itemIndex, 1);
    }
  }

  renderCart();
}

function openCart() {
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  backdrop.hidden = false;
}

function closeCart() {
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  backdrop.hidden = true;
}

function buildOrderText(name, phone) {
  const lines = cart.map(
    (item, index) =>
      `${index + 1}. ${item.name} | Qty: ${item.quantity} | Price: ₹${item.price} | Subtotal: ₹${
        item.price * item.quantity
      }`
  );

  const totals = getCartTotals();

  return [
    `Customer Name: ${name}`,
    `Phone Number: ${phone}`,
    "",
    "Items:",
    ...lines,
    "",
    `Total Items: ${totals.count}`,
    `Grand Total: ₹${totals.total}`,
  ].join("\n");
}

function resetCart() {
  cart.length = 0;
  renderCart();
}

function getEmailParams(customerName, customerPhone, orderMessage) {
  return {
    to_email: OWNER_EMAIL,
    owner_email: OWNER_EMAIL,
    customer_name: customerName,
    customer_phone: customerPhone,
    order_items: orderMessage,
    order_summary: orderMessage,
    reply_to: customerPhone,
    shop_name: "The Construction",
  };
}

function hasEmailJsConfig() {
  return (
    EMAILJS_PUBLIC_KEY !== "YOUR_PUBLIC_KEY" &&
    EMAILJS_SERVICE_ID !== "YOUR_SERVICE_ID" &&
    EMAILJS_TEMPLATE_ID !== "YOUR_TEMPLATE_ID"
  );
}

function bindProductButtons() {
  document.querySelectorAll(".add-to-cart").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest(".product-card");

      if (!card) {
        return;
      }

      const product = {
        name: card.dataset.name,
        price: Number(card.dataset.price),
        image: card.dataset.image,
      };

      addItemToCart(product);
      openCart();
    });
  });
}

function setupCarouselAutoSlide() {
  if (!carousel) {
    return;
  }

  let userInteracting = false;

  carousel.addEventListener("pointerdown", () => {
    userInteracting = true;
  });

  carousel.addEventListener("pointerup", () => {
    userInteracting = false;
  });

  setInterval(() => {
    if (userInteracting) {
      return;
    }

    const maxLeft = carousel.scrollWidth - carousel.clientWidth;

    if (maxLeft <= 0) {
      return;
    }

    const nextLeft = carousel.scrollLeft + 300 >= maxLeft ? 0 : carousel.scrollLeft + 300;
    carousel.scrollTo({ left: nextLeft, behavior: "smooth" });
  }, AUTO_SLIDE_DELAY);
}

cartItemsElement.addEventListener("click", (event) => {
  const actionButton = event.target.closest("button[data-action]");

  if (!actionButton) {
    return;
  }

  const action = actionButton.dataset.action;
  const productName = actionButton.dataset.name;

  if (!action || !productName) {
    return;
  }

  updateQuantity(productName, action);
});

cartButton.addEventListener("click", openCart);
heroCartBtn.addEventListener("click", openCart);
closeCartButton.addEventListener("click", closeCart);
backdrop.addEventListener("click", closeCart);

orderForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!cart.length) {
    alert("Your cart is empty. Please add items before placing an order.");
    return;
  }

  const customerName = document.getElementById("customerName").value.trim();
  const customerPhone = document.getElementById("customerPhone").value.trim();

  if (!customerName || !customerPhone) {
    alert("Please enter customer name and phone number.");
    return;
  }

  const orderMessage = buildOrderText(customerName, customerPhone);

  if (!hasEmailJsConfig()) {
    alert(
      "EmailJS is not configured yet.\n\nPlease add your EmailJS keys in script.js.\n\nOrder Preview:\n" +
        orderMessage
    );
    return;
  }

  sendOrderBtn.disabled = true;
  sendOrderBtn.textContent = "Sending...";

  try {
    await window.emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      getEmailParams(customerName, customerPhone, orderMessage)
    );

    alert("Order sent successfully. We will contact you soon.");
    resetCart();
    orderForm.reset();
    closeCart();
  } catch (error) {
    console.error("EmailJS send failed:", error);
    alert("Unable to send order right now. Please try again after a moment.");
  } finally {
    sendOrderBtn.disabled = false;
    sendOrderBtn.textContent = "Send Order";
  }
});

bindProductButtons();
setupCarouselAutoSlide();
renderCart();
