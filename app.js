const incomeCategories = ["Salary", "Freelance", "Business", "Investment", "Gift", "Other"];
const expenseCategories = ["Food", "Transport", "Rent", "Shopping", "Bills", "Education", "Health", "Entertainment", "Other"];
const chartColors = ["#2563eb", "#0f9f6e", "#f59e0b", "#d94a4a", "#7c3aed", "#0891b2", "#db2777", "#475569", "#65a30d"];

const form = document.querySelector("#transactionForm");
const titleInput = document.querySelector("#title");
const amountInput = document.querySelector("#amount");
const categorySelect = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const monthFilter = document.querySelector("#monthFilter");
const tableBody = document.querySelector("#transactionTable");
const emptyTableState = document.querySelector("#emptyTableState");
const emptyChartState = document.querySelector("#emptyChartState");
const clearAllButton = document.querySelector("#clearAll");
const transactionCount = document.querySelector("#transactionCount");
const incomeTotal = document.querySelector("#incomeTotal");
const expenseTotal = document.querySelector("#expenseTotal");
const balanceTotal = document.querySelector("#balanceTotal");

let transactions = JSON.parse(localStorage.getItem("expenseTrackerTransactions")) || [];
let categoryChart;

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

function getCurrentMonth() {
  return getToday().slice(0, 7);
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;"
  })[character]);
}

function saveTransactions() {
  localStorage.setItem("expenseTrackerTransactions", JSON.stringify(transactions));
}

function getSelectedType() {
  return document.querySelector("input[name='type']:checked").value;
}

function loadCategories() {
  const categories = getSelectedType() === "income" ? incomeCategories : expenseCategories;
  categorySelect.innerHTML = categories.map((category) => `<option value="${category}">${category}</option>`).join("");
}

function getMonthlyTransactions() {
  return transactions
    .filter((transaction) => transaction.date.startsWith(monthFilter.value))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

function renderSummary(monthlyTransactions) {
  const income = monthlyTransactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const expense = monthlyTransactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);

  incomeTotal.textContent = formatMoney(income);
  expenseTotal.textContent = formatMoney(expense);
  balanceTotal.textContent = formatMoney(income - expense);
}

function renderTable(monthlyTransactions) {
  tableBody.innerHTML = monthlyTransactions.map((transaction) => `
    <tr>
      <td>${new Date(transaction.date).toLocaleDateString("en-IN")}</td>
      <td><strong>${escapeHtml(transaction.title)}</strong></td>
      <td>${transaction.category}</td>
      <td><span class="tag ${transaction.type}">${transaction.type}</span></td>
      <td class="amount-col">${formatMoney(transaction.amount)}</td>
      <td><button class="delete-btn" type="button" data-id="${transaction.id}" aria-label="Delete transaction">x</button></td>
    </tr>
  `).join("");

  emptyTableState.style.display = monthlyTransactions.length ? "none" : "block";
  transactionCount.textContent = `${monthlyTransactions.length} ${monthlyTransactions.length === 1 ? "record" : "records"} this month`;
}

function getExpenseCategoryTotals(monthlyTransactions) {
  return monthlyTransactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((totals, transaction) => {
      totals[transaction.category] = (totals[transaction.category] || 0) + transaction.amount;
      return totals;
    }, {});
}

function renderChart(monthlyTransactions) {
  const categoryTotals = getExpenseCategoryTotals(monthlyTransactions);
  const labels = Object.keys(categoryTotals);
  const data = Object.values(categoryTotals);
  emptyChartState.style.display = labels.length ? "none" : "block";

  if (!window.Chart) {
    emptyChartState.textContent = "Chart.js could not load. Please check your internet connection.";
    emptyChartState.style.display = "block";
    return;
  }

  if (categoryChart) {
    categoryChart.destroy();
  }

  categoryChart = new Chart(document.querySelector("#categoryChart"), {
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: chartColors,
        borderColor: "#ffffff",
        borderWidth: 4,
        hoverOffset: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            boxWidth: 12,
            boxHeight: 12,
            color: "#172033",
            font: {
              family: "Inter",
              size: 13,
              weight: "600"
            }
          }
        },
        tooltip: {
          callbacks: {
            label: (context) => `${context.label}: ${formatMoney(context.raw)}`
          }
        }
      },
      cutout: "64%"
    }
  });
}

function renderApp() {
  const monthlyTransactions = getMonthlyTransactions();
  renderSummary(monthlyTransactions);
  renderTable(monthlyTransactions);
  renderChart(monthlyTransactions);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  transactions.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type: getSelectedType(),
    title: titleInput.value.trim(),
    amount: Number(amountInput.value),
    category: categorySelect.value,
    date: dateInput.value
  });

  saveTransactions();
  form.reset();
  dateInput.value = getToday();
  loadCategories();
  renderApp();
});

document.querySelectorAll("input[name='type']").forEach((input) => {
  input.addEventListener("change", loadCategories);
});

tableBody.addEventListener("click", (event) => {
  const button = event.target.closest(".delete-btn");
  if (!button) return;

  transactions = transactions.filter((transaction) => transaction.id !== button.dataset.id);
  saveTransactions();
  renderApp();
});

clearAllButton.addEventListener("click", () => {
  const selectedMonth = monthFilter.value;
  const hasMonthlyTransactions = transactions.some((transaction) => transaction.date.startsWith(selectedMonth));
  if (!hasMonthlyTransactions) return;

  const confirmed = confirm("Clear all transactions for the selected month?");
  if (!confirmed) return;

  transactions = transactions.filter((transaction) => !transaction.date.startsWith(selectedMonth));
  saveTransactions();
  renderApp();
});

monthFilter.addEventListener("change", renderApp);

monthFilter.value = getCurrentMonth();
dateInput.value = getToday();
loadCategories();
renderApp();
