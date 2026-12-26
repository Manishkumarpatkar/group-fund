
const members = [
  { name: "Manish", total: 400, history: [] },
  { name: "Rahul", total: 200, history: [] },
  { name: "Dipesh", total: 400, history: [] },
  { name: "Amit", total: 200, history: [] },
  { name: "Vijay", total: 400, history: [] }
];

const memberList = document.getElementById("member-list");

function updateAmountDisplay() {
  document.getElementById("total").innerText =
    "₹" + members.reduce((sum, m) => sum + m.total, 0);

  memberList.innerHTML = "";

  members.forEach((member) => {
    const card = document.createElement("div");
    card.className = "member-card";

    const paid = member.history.length > 0;

card.innerHTML = `
  <h3>${member.name}</h3>
  <p>Total Deposited: ₹${member.total}</p>
  <p>Payments: ${member.history.length}</p>
  <p class="${paid ? 'paid' : 'pending'}">
    ${paid ? 'PAID ✓' : 'PENDING !'}
  </p>
`;

    memberList.appendChild(card);
  });
}

function updateAmount() {
  const index = Number(document.getElementById("selectMember").value);
  const amount = Number(document.getElementById("newAmount").value);

  if (!Number.isFinite(amount) || amount < 0) {
    alert("Valid amount enter karo");
    return;
  }

  members[index].total = amount;
  updateAmountDisplay();
  alert("Amount updated!");
}

function confirmMonthlyPayment() {
  const index = Number(document.getElementById("selectMember").value);
  const month = document.getElementById("paymentMonth").value;
  const amount = Number(document.getElementById("monthlyAmount").value);
  const member = members[index];

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("Valid payment enter karo");
    return;
  }

  if (member.history.some(p => p.month === month)) {
    alert("Is month ka payment already recorded hai!");
    return;
  }

  member.history.push({ month, amount });
  member.total += amount;

  updateAmountDisplay();
  alert(member.name + " ka payment recorded!");
}

function showHistory() {
  const index = Number(document.getElementById("historyMember").value);
  const history = members[index].history;
  const box = document.getElementById("historyList");

  if (history.length === 0) {
    box.innerText = "No payment history found.";
    return;
  }

  box.innerHTML = history.map(p =>
    `<div>${p.month}: ₹${p.amount} ✓</div>`
  ).join("");
}

function updatePayment() {
  confirmMonthlyPayment();
}

function loginAdmin() {
  const password = document.getElementById("adminPassword").value;

  if (password === "Fund123") {
    alert("Demo login successful!");
  } else {
    alert("Wrong password!");
  }
}

updateAmountDisplay();

