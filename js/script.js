/* ==========================================================
   North Star Bakery - JavaScript
   1. Pre-Order List (products.html)
   2. Pre-filling the request form from saved data (contact.html)
   3. Form validation (contact.html)
   This file is loaded on every page. Each part checks that its
   elements exist before it runs, so nothing breaks on other pages.
   ========================================================== */

/* ---------- Data ---------- */

// Every product a customer can add to their pre-order list.
// minPrice and maxPrice match the price ranges shown on the Products page.
const PRODUCTS = [
  { id: "signature-sourdough", name: "Signature Sourdough", category: "Breads", minPrice: 8, maxPrice: 10 },
  { id: "honey-wheat", name: "Honey Whole Wheat", category: "Breads", minPrice: 7, maxPrice: 9 },
  { id: "seeded-rye", name: "Seeded Rye", category: "Breads", minPrice: 8, maxPrice: 10 },
  { id: "butter-croissant", name: "Butter Croissants", category: "Pastries", minPrice: 3.5, maxPrice: 4.5 },
  { id: "cinnamon-roll", name: "Cinnamon Rolls", category: "Pastries", minPrice: 4, maxPrice: 5 },
  { id: "seasonal-scone", name: "Seasonal Scones", category: "Pastries", minPrice: 3, maxPrice: 4 },
  { id: "celebration-cake", name: "Celebration Cake", category: "Cakes", minPrice: 35, maxPrice: 120 },
  { id: "cupcake-dozen", name: "Cupcake Dozen", category: "Cakes", minPrice: 30, maxPrice: 42 },
  { id: "dessert-tray", name: "Event Dessert Tray", category: "Cakes", minPrice: 45, maxPrice: 150 }
];

// Names of the keys used in localStorage, kept in one place.
const STORAGE_KEYS = {
  preorderList: "northStarPreorderList",
  customer: "northStarCustomer"
};

// Minimum notice, in days, for each type of request.
const NOTICE_DAYS = {
  "pre-order": 2,
  "custom-cake": 5,
  "question": 0
};

const MAX_QUANTITY = 24;

/* ---------- localStorage helpers ---------- */

// Reads a saved value and turns it back into an object.
// Returns the fallback if nothing is saved or the saved value is broken.
function loadFromStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    return fallback;
  }
}

// Turns an object into text and saves it.
function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Storage can be blocked in private browsing. The page still works without it.
  }
}

/* ==========================================================
   1. Pre-Order List (products.html)
   The list is an object like { "signature-sourdough": 2, "cinnamon-roll": 6 }
   ========================================================== */

function getPreorderList() {
  return loadFromStorage(STORAGE_KEYS.preorderList, {});
}

function savePreorderList(list) {
  saveToStorage(STORAGE_KEYS.preorderList, list);
}

function findProduct(productId) {
  return PRODUCTS.find(function (product) {
    return product.id === productId;
  });
}

function formatPrice(amount) {
  return "$" + amount.toFixed(2).replace(".00", "");
}

// Changes the quantity of one item. A quantity of 0 removes it.
function changeQuantity(productId, change) {
  const list = getPreorderList();
  const newQuantity = (list[productId] || 0) + change;

  if (newQuantity <= 0) {
    delete list[productId];
  } else {
    list[productId] = Math.min(newQuantity, MAX_QUANTITY);
  }

  savePreorderList(list);
  renderPreorderList();
}

function clearPreorderList() {
  savePreorderList({});
  renderPreorderList();
}

// Adds up the low and high end of the price range for the whole list.
function calculateTotals(list) {
  const totals = { items: 0, min: 0, max: 0 };

  Object.keys(list).forEach(function (productId) {
    const product = findProduct(productId);
    const quantity = list[productId];
    if (product) {
      totals.items += quantity;
      totals.min += product.minPrice * quantity;
      totals.max += product.maxPrice * quantity;
    }
  });

  return totals;
}

// Builds one row of the list: name, quantity, and minus / plus / remove buttons.
function createListItem(product, quantity) {
  const item = document.createElement("li");
  item.className = "preorder-item";

  const label = document.createElement("span");
  label.className = "preorder-item-name";
  label.textContent = product.name;

  const controls = document.createElement("div");
  controls.className = "quantity-controls";

  const minus = document.createElement("button");
  minus.type = "button";
  minus.className = "quantity-button";
  minus.textContent = "−";
  minus.setAttribute("aria-label", "Remove one " + product.name);
  minus.addEventListener("click", function () {
    changeQuantity(product.id, -1);
  });

  const count = document.createElement("span");
  count.className = "quantity-count";
  count.textContent = quantity;

  const plus = document.createElement("button");
  plus.type = "button";
  plus.className = "quantity-button";
  plus.textContent = "+";
  plus.setAttribute("aria-label", "Add one more " + product.name);
  plus.addEventListener("click", function () {
    changeQuantity(product.id, 1);
  });

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "remove-button";
  remove.textContent = "Remove";
  remove.setAttribute("aria-label", "Remove " + product.name + " from your list");
  remove.addEventListener("click", function () {
    changeQuantity(product.id, -quantity);
  });

  controls.append(minus, count, plus, remove);
  item.append(label, controls);
  return item;
}

// Updates the "Add" buttons on each product card to show what is already on the list.
function updateAddButtons(list) {
  document.querySelectorAll(".add-button").forEach(function (button) {
    const productId = button.dataset.product;
    const quantity = list[productId] || 0;
    const card = button.closest(".card");

    if (quantity > 0) {
      button.textContent = "Add another (" + quantity + " on list)";
      button.classList.add("is-added");
      card.classList.add("is-selected");
    } else {
      button.textContent = "Add to pre-order list";
      button.classList.remove("is-added");
      card.classList.remove("is-selected");
    }
  });
}

// Redraws the whole Pre-Order List panel from the saved data.
function renderPreorderList() {
  const listElement = document.getElementById("preorder-items");
  if (!listElement) {
    return;
  }

  const list = getPreorderList();
  const totals = calculateTotals(list);
  const emptyMessage = document.getElementById("preorder-empty");
  const summary = document.getElementById("preorder-summary");
  const actions = document.getElementById("preorder-actions");

  listElement.innerHTML = "";
  Object.keys(list).forEach(function (productId) {
    const product = findProduct(productId);
    if (product) {
      listElement.appendChild(createListItem(product, list[productId]));
    }
  });

  const hasItems = totals.items > 0;
  emptyMessage.hidden = hasItems;
  actions.hidden = !hasItems;
  summary.textContent = hasItems
    ? totals.items + (totals.items === 1 ? " item" : " items") +
      " · Estimated total: " + formatPrice(totals.min) + " to " + formatPrice(totals.max)
    : "";

  updateAddButtons(list);
}

function setUpPreorderList() {
  const panel = document.getElementById("preorder-panel");
  if (!panel) {
    return;
  }

  document.querySelectorAll(".add-button").forEach(function (button) {
    button.addEventListener("click", function () {
      changeQuantity(button.dataset.product, 1);
    });
  });

  document.getElementById("clear-list").addEventListener("click", clearPreorderList);

  // Load the saved list as soon as the page opens.
  renderPreorderList();
}

/* ==========================================================
   2. Pre-filling the request form (contact.html)
   ========================================================== */

// Turns the saved list into text like "Signature Sourdough x 2".
function preorderListToText(list) {
  return Object.keys(list)
    .map(function (productId) {
      const product = findProduct(productId);
      return product ? product.name + " x " + list[productId] : "";
    })
    .filter(function (line) {
      return line !== "";
    })
    .join("\n");
}

function prefillForm(form) {
  const customer = loadFromStorage(STORAGE_KEYS.customer, null);
  const list = getPreorderList();
  const listText = preorderListToText(list);
  const notes = [];

  // Remember returning customers' name and email.
  if (customer) {
    form.elements["name"].value = customer.name || "";
    form.elements["email"].value = customer.email || "";
    notes.push("Welcome back, " + customer.name + "! We filled in your name and email.");
  }

  // Bring over the items picked on the Products page.
  if (listText && form.elements["item-details"].value.trim() === "") {
    form.elements["item-details"].value = listText;
    document.getElementById("type-preorder").checked = true;
    notes.push("Your pre-order list from the Products page has been added to Item details.");
  }

  const note = document.getElementById("prefill-note");
  if (notes.length > 0) {
    note.textContent = notes.join(" ");
    note.hidden = false;
  }
}

/* ==========================================================
   3. Form validation (contact.html)
   ========================================================== */

// Returns a date as "YYYY-MM-DD", the same format the date input uses.
function toDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

function addDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

function getSelectedRequestType(form) {
  const checked = form.querySelector('input[name="request-type"]:checked');
  return checked ? checked.value : "";
}

// Each rule checks one field and returns an error message, or "" if the field is fine.
const VALIDATION_RULES = [
  {
    field: "name",
    check: function (value) {
      if (value === "") return "Please enter your name.";
      if (value.length < 2) return "Your name needs at least 2 characters.";
      return "";
    }
  },
  {
    field: "email",
    check: function (value) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (value === "") return "Please enter your email so we can confirm your order.";
      if (!emailPattern.test(value)) return "Please enter a valid email, like name@example.com.";
      return "";
    }
  },
  {
    field: "request-type",
    check: function (value) {
      return value === "" ? "Please choose a request type." : "";
    }
  },
  {
    field: "pickup-date",
    check: function (value, form) {
      const requestType = getSelectedRequestType(form);
      const noticeDays = NOTICE_DAYS[requestType] || 0;
      const earliest = addDays(noticeDays);

      if (value === "") return "Please choose a pickup date.";
      if (value < addDays(0)) return "That date has already passed. Please pick a future date.";
      if (value < earliest) {
        return requestType === "custom-cake"
          ? "Custom cakes need 5 days notice. The earliest pickup is " + earliest + "."
          : "Pre-orders need 2 days notice. The earliest pickup is " + earliest + ".";
      }
      return "";
    }
  },
  {
    field: "item-details",
    check: function (value) {
      if (value === "") return "Please tell us what you would like to order or ask.";
      if (value.length < 5) return "Please add a little more detail (at least 5 characters).";
      if (value.length > 500) return "Please keep item details under 500 characters.";
      return "";
    }
  },
  {
    field: "allergies",
    check: function (value) {
      return value.length > 300 ? "Please keep allergy notes under 300 characters." : "";
    }
  }
];

function getFieldValue(form, fieldName) {
  if (fieldName === "request-type") {
    return getSelectedRequestType(form);
  }
  return form.elements[fieldName].value.trim();
}

// Shows or clears the error message under one field.
function showFieldError(form, fieldName, message) {
  const errorElement = document.getElementById(fieldName + "-error");
  errorElement.textContent = message;

  const inputs = fieldName === "request-type"
    ? form.querySelectorAll('input[name="request-type"]')
    : [form.elements[fieldName]];

  inputs.forEach(function (input) {
    if (message) {
      input.setAttribute("aria-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
    }
  });
}

// Runs one rule and shows the result. Returns true if the field is valid.
function validateField(form, rule) {
  const message = rule.check(getFieldValue(form, rule.field), form);
  showFieldError(form, rule.field, message);
  return message === "";
}

// Checks every field. Returns the first invalid field name, or "" if all are valid.
function validateForm(form) {
  let firstInvalid = "";
  VALIDATION_RULES.forEach(function (rule) {
    const isValid = validateField(form, rule);
    if (!isValid && firstInvalid === "") {
      firstInvalid = rule.field;
    }
  });
  return firstInvalid;
}

function focusField(form, fieldName) {
  const target = fieldName === "request-type"
    ? form.querySelector('input[name="request-type"]')
    : form.elements[fieldName];
  target.focus();
}

function showSuccess(form, customerName) {
  const success = document.getElementById("form-success");
  success.textContent = "Thank you, " + customerName +
    "! Your request was received. We will email you within one business day to confirm.";
  success.hidden = false;
  success.focus();
}

function handleSubmit(event) {
  event.preventDefault();
  const form = event.target;
  document.getElementById("form-success").hidden = true;

  const firstInvalid = validateForm(form);
  if (firstInvalid !== "") {
    focusField(form, firstInvalid);
    return;
  }

  // The form is valid: remember the customer and empty the pre-order list.
  const customer = {
    name: getFieldValue(form, "name"),
    email: getFieldValue(form, "email")
  };
  saveToStorage(STORAGE_KEYS.customer, customer);
  savePreorderList({});

  form.reset();
  form.elements["name"].value = customer.name;
  form.elements["email"].value = customer.email;
  document.getElementById("prefill-note").hidden = true;
  showSuccess(form, customer.name);
}

function setUpFormValidation() {
  const form = document.getElementById("contact-form");
  if (!form) {
    return;
  }

  // Do not allow pickup dates in the past.
  form.elements["pickup-date"].min = addDays(0);

  // Re-check a field when the user leaves it, and clear its error as they fix it.
  VALIDATION_RULES.forEach(function (rule) {
    const inputs = rule.field === "request-type"
      ? form.querySelectorAll('input[name="request-type"]')
      : [form.elements[rule.field]];

    inputs.forEach(function (input) {
      input.addEventListener("blur", function () {
        if (rule.field !== "request-type") {
          validateField(form, rule);
        }
      });
      input.addEventListener("input", function () {
        if (document.getElementById(rule.field + "-error").textContent !== "") {
          validateField(form, rule);
        }
      });
      input.addEventListener("change", function () {
        if (rule.field === "request-type") {
          validateField(form, rule);
          // The notice period depends on the request type, so re-check the date too.
          if (form.elements["pickup-date"].value !== "") {
            const dateRule = VALIDATION_RULES.find(function (r) {
              return r.field === "pickup-date";
            });
            validateField(form, dateRule);
          }
        }
      });
    });
  });

  form.addEventListener("submit", handleSubmit);

  // Clearing the form also clears the error messages.
  form.addEventListener("reset", function () {
    VALIDATION_RULES.forEach(function (rule) {
      showFieldError(form, rule.field, "");
    });
  });

  prefillForm(form);
}

/* ---------- Start everything once the page has loaded ---------- */
document.addEventListener("DOMContentLoaded", function () {
  setUpPreorderList();
  setUpFormValidation();
});
