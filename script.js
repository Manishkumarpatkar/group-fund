
const SUPABASE_URL = "https://dgzhbuacwttmwbraopyj.supabase.co";
const SUPABASE_KEY = "sb_publishable__I-cuwFpQQbmSkoqtCLJ0w_0zCmBKJk";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (id) => document.getElementById(id);

let members = [];
let payments = [];
let isAdmin = false;

const MONTHLY_AMOUNT = 200;

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function money(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

function message(id, text, color = "red") {
  $(id).textContent = text;
  $(id).style.color = color;
}

// LOAD DATA
async function loadData() {
  const memberResult = await db
    .from("Members")
    .select("*")
    .order("id");

  if (memberResult.error) {
    console.error(memberResult.error);
    $("member-list").textContent = memberResult.error.message;
    return;
  }

  const paymentResult = await db
    .from("Payments")
    .select("*")
    .order("paid_at", { ascending: false });

  if (paymentResult.error) {
    console.error(paymentResult.error);
    $("member-list").textContent = paymentResult.error.message;
    return;
  }

  members = memberResult.data || [];
  payments = paymentResult.data || [];

  renderDashboard();
  renderMembers();
  fillSelects();
  renderHistory();
}

// DASHBOARD
function renderDashboard() {
  const total = payments.reduce(
    (sum, p) => sum + Number(p.amount || 0), 0
  );

  $("total").textContent = money(total);
  $("members").textContent = members.length;
}

// MEMBERS
function renderMembers() {
  const list = $("member-list");
  list.replaceChildren();

  if (!members.length) {
    list.textContent = "No members found.";
    return;
  }

  members.forEach((member) => {
    const totalPaid = payments
      .filter(p => p.member_id === member.id)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

      const paidThisMonth = payments.some(
        p => Number(p.member_id) === Number(member.id) &&
             p.month === currentMonth() &&
             Number(p.amount) >= MONTHLY_AMOUNT
      );

    const row = document.createElement("div");
    row.className = "member";

    const info = document.createElement("div");
    info.className = "member-info";

    const name = document.createElement("strong");
    name.textContent = member.name;

    const total = document.createElement("span");
    total.textContent = "Total: " + money(totalPaid);

    info.append(name, total);

    const status = document.createElement("span");
    status.className = paidThisMonth ? "paid" : "pending";
    status.textContent = paidThisMonth ? "PAID" : "PENDING";

    row.append(info, status);
    list.append(row);
  });
}

// DROPDOWNS
function fillSelects() {
  ["selectMember", "historyMember"].forEach((id) => {
    const select = $(id);
    const oldValue = select.value;

    select.replaceChildren();

    const first = document.createElement("option");
    first.value = "";
    first.textContent = "Select Member";
    select.append(first);

    members.forEach(member => {
      const option = document.createElement("option");
      option.value = member.id;
      option.textContent = member.name;
      select.append(option);
    });

    select.value = oldValue;
  });
}

// ADMIN LOGIN
$("loginBtn").addEventListener("click", async () => {
  const email = $("adminEmail").value.trim();
  const password = $("adminPassword").value;

  if (!email || !password) {
    message("loginMessage", "Email aur password bharo.");
    return;
  }

  message("loginMessage", "Logging in...", "blue");

  const { data, error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    message("loginMessage", error.message);
    return;
  }

  const { data: admin, error: adminError } = await db
    .from("admins")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (adminError || !admin) {
    await db.auth.signOut();
    message("loginMessage", "This account is not an authorized admin.");
    return;
  }

  isAdmin = true;

  $("adminControls").classList.remove("hidden");
  $("loginBox").classList.add("hidden");

  await loadData();
});

// ADD MEMBER
$("addMemberBtn").addEventListener("click", async () => {
  if (!isAdmin) return;

  const name = $("newName").value.trim();
  const phone = $("newPhone").value.trim();

  if (!name || !phone) {
    message("addMessage", "Name aur WhatsApp number bharo.");
    return;
  }

  const { error } = await db
    .from("Members")
    .insert([{ name, phone }]);

  if (error) {
    message("addMessage", error.message);
    return;
  }

  $("newName").value = "";
  $("newPhone").value = "";

  message("addMessage", "Member added successfully!", "green");
  await loadData();
});

// SAVE PAYMENT
$("savePaymentBtn").addEventListener("click", async () => {
  if (!isAdmin) return;

  const memberId = Number($("selectMember").value);
  const amount = Number($("newAmount").value);
  const month = $("paymentMonth").value;

  if (!memberId || !month || !Number.isFinite(amount) || amount <= 0) {
    message("paymentMessage", "Member, month aur valid amount bharo.");
    return;
  }

  message("paymentMessage", "Saving payment...", "blue");

  const existing = payments.find(
    p => p.member_id === memberId && p.month === month
  );

  let result;

  if (existing) {
    result = await db
      .from("Payments")
      .update({
        amount,
        paid_at: new Date().toISOString()
      })
      .eq("id", existing.id);
  } else {
    result = await db
      .from("Payments")
      .insert([{ member_id: memberId, month, amount }]);
  }

  if (result.error) {
    message("paymentMessage", result.error.message);
    return;
  }

  const member = members.find(m => m.id === memberId);

  await loadData();

  $("newAmount").value = "";

  // WHATSAPP MESSAGE
  let phone = String(member.phone || "").replace(/\D/g, "");

  if (phone.length === 10) {
    phone = "91" + phone;
  }

  const text =
    `Hello ${member.name}, your group fund payment of ${money(amount)} for ${month} has been recorded. Thank you!`;

  const box = $("paymentMessage");
  box.replaceChildren();

  const success = document.createElement("p");
  success.textContent = "Payment saved successfully!";
  success.style.color = "green";
  box.append(success);

  if (phone.length >= 11) {
    const link = document.createElement("a");
    link.href = "https://wa.me/" + phone + "?text=" + encodeURIComponent(text);
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Send WhatsApp Message";
    box.append(link);
  } else {
    const warning = document.createElement("p");
    warning.textContent = "Member ka valid WhatsApp number add karo.";
    box.append(warning);
  }
});

// PAYMENT HISTORY
function renderHistory() {
  const memberId = Number($("historyMember").value);
  const list = $("historyList");
  list.replaceChildren();

  if (!memberId) {
    list.textContent = "Select a member to view history.";
    return;
  }

  const records = payments.filter(p => p.member_id === memberId);

  if (!records.length) {
    list.textContent = "No payment history.";
    return;
  }

  records.forEach(payment => {
    const item = document.createElement("div");
    item.className = "history-item";
    item.textContent = payment.month + " | " + money(payment.amount);
    list.append(item);
  });
}

$("historyMember").addEventListener("change", renderHistory);

// LOGOUT
$("logoutBtn").addEventListener("click", async () => {
  await db.auth.signOut();

  isAdmin = false;

  $("adminControls").classList.add("hidden");
  $("loginBox").classList.remove("hidden");

  $("adminEmail").value = "";
  $("adminPassword").value = "";

  message("loginMessage", "Logged out successfully.", "green");
});

// INITIAL SETUP
$("paymentMonth").value = currentMonth();

loadData();

