const API_BASE = '/api';
let token = localStorage.getItem('token');
let plans = [];

// Check authentication on load
if (!token) {
  window.location.href = '/';
}

// Set auth header
const getHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}`
});

// Show message
const showMessage = (message, type = 'info') => {
  const alert = `<div class="alert alert-${type} alert-dismissible fade show" role="alert">
    ${message}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  </div>`;
  document.querySelector('.container').insertAdjacentHTML('afterbegin', alert);
  setTimeout(() => document.querySelector('.alert').remove(), 5000);
};

// Logout
document.getElementById('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem('token');
  window.location.href = '/';
});

// Load users
async function loadUsers() {
  try {
    const response = await fetch(`${API_BASE}/admin/users`, { headers: getHeaders() });
    const data = await response.json();
    if (data.success) {
      const tbody = document.querySelector('#usersTable tbody');
      tbody.innerHTML = '';
      data.users.forEach(user => {
        const planName = user.subscriptionPlan ? user.subscriptionPlan.name : 'None';
        const row = `
          <tr>
            <td>${user.email}</td>
            <td><span class="badge bg-${planName === 'premium' ? 'success' : planName === 'golden' ? 'warning' : 'secondary'}">${planName}</span></td>
            <td><span class="badge bg-${user.isActive ? 'success' : 'danger'}">${user.isActive ? 'Active' : 'Inactive'}</span></td>
            <td>${new Date(user.createdAt).toLocaleDateString()}</td>
            <td>
              <button class="btn btn-sm btn-outline-primary" onclick="editPlan('${user._id}', '${planName}')">Edit Plan</button>
              <button class="btn btn-sm btn-outline-danger" onclick="deactivateUser('${user._id}')">Deactivate</button>
            </td>
          </tr>
        `;
        tbody.innerHTML += row;
      });
    } else {
      showMessage(data.message, 'danger');
    }
  } catch (error) {
    showMessage('Error loading users', 'danger');
  }
}

// Load plans
async function loadPlans() {
  try {
    const response = await fetch(`${API_BASE}/admin/plans`, { headers: getHeaders() });
    const data = await response.json();
    if (data.success) {
      plans = data.plans;
      const tbody = document.querySelector('#plansTable tbody');
      tbody.innerHTML = '';
      data.plans.forEach(plan => {
        const row = `
          <tr>
            <td>${plan.name}</td>
            <td>${plan.description}</td>
            <td>${plan.questionsLimit === 999999 ? 'Unlimited' : plan.questionsLimit}</td>
            <td>${plan.price} SAR</td>
            <td><span class="badge bg-${plan.isActive ? 'success' : 'secondary'}">${plan.isActive ? 'Active' : 'Inactive'}</span></td>
            <td>
              <button class="btn btn-sm btn-outline-primary" onclick="editPlanModal('${plan._id}')">Edit</button>
              <button class="btn btn-sm btn-outline-danger" onclick="togglePlan('${plan._id}', ${plan.isActive})">Toggle</button>
            </td>
          </tr>
        `;
        tbody.innerHTML += row;
      });

      // Populate user plan select
      const select = document.getElementById('userPlan');
      select.innerHTML = '<option value="">None</option>';
      plans.forEach(plan => {
        select.innerHTML += `<option value="${plan._id}">${plan.name} - ${plan.price} SAR</option>`;
      });
    }
  } catch (error) {
    showMessage('Error loading plans', 'danger');
  }
}

// Load payments
async function loadPayments() {
  try {
    const response = await fetch(`${API_BASE}/admin/payments`, { headers: getHeaders() });
    const data = await response.json();
    if (data.success) {
      const tbody = document.querySelector('#paymentsTable tbody');
      tbody.innerHTML = '';
      data.payments.forEach(payment => {
        const userEmail = payment.user ? payment.user.email : 'Unknown';
        const planName = payment.plan ? payment.plan.name : 'Unknown';
        const row = `
          <tr>
            <td>${userEmail}</td>
            <td>${planName}</td>
            <td>${payment.amount} SAR</td>
            <td><span class="badge bg-${payment.status === 'completed' ? 'success' : payment.status === 'pending' ? 'warning' : 'danger'}">${payment.status.toUpperCase()}</span></td>
            <td>${payment.paypalTransactionId || 'N/A'}</td>
            <td>${new Date(payment.createdAt).toLocaleString()}</td>
          </tr>
        `;
        tbody.innerHTML += row;
      });
    }
  } catch (error) {
    showMessage('Error loading payments', 'danger');
  }
}

// Add user
async function addUser() {
  const email = document.getElementById('userEmail').value;
  const password = document.getElementById('userPassword').value;
  const planId = document.getElementById('userPlan').value;

  if (!email || !password) {
    showMessage('Email and password required', 'warning');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/admin/users`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email, password, planId })
    });
    const data = await response.json();
    if (data.success) {
      showMessage('User added successfully', 'success');
      bootstrap.Modal.getInstance(document.getElementById('addUserModal')).hide();
      document.getElementById('addUserForm').reset();
      loadUsers();
    } else {
      showMessage(data.message, 'danger');
    }
  } catch (error) {
    showMessage('Error adding user', 'danger');
  }
}

// Edit plan for user
async function editPlan(userId, currentPlan) {
  const planId = prompt(`Enter plan ID for user (current: ${currentPlan}):`);
  if (!planId) return;

  try {
    const response = await fetch(`${API_BASE}/admin/update-plan`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ userId, planId })
    });
    const data = await response.json();
    if (data.success) {
      showMessage('Plan updated', 'success');
      loadUsers();
    } else {
      showMessage(data.message, 'danger');
    }
  } catch (error) {
    showMessage('Error updating plan', 'danger');
  }
}

// Deactivate user
async function deactivateUser(userId) {
  if (!confirm('Deactivate this user?')) return;

  try {
    const response = await fetch(`${API_BASE}/admin/users/${userId}/deactivate`, {
      method: 'PUT',
      headers: getHeaders()
    });
    const data = await response.json();
    if (data.success) {
      showMessage('User deactivated', 'success');
      loadUsers();
    }
  } catch (error) {
    showMessage('Error deactivating user', 'danger');
  }
}

// Edit plan modal
function editPlanModal(planId) {
  const plan = plans.find(p => p._id === planId);
  if (plan) {
    document.getElementById('planId').value = plan._id;
    document.getElementById('planModalTitle').textContent = 'Edit Plan';
    document.getElementById('planName').value = plan.name;
    document.getElementById('planDescription').value = plan.description;
    document.getElementById('planQuestionsLimit').value = plan.questionsLimit;
    document.getElementById('planPrice').value = plan.price;
    document.getElementById('planPaypalId').value = plan.paypalPlanId || '';
    new bootstrap.Modal(document.getElementById('addPlanModal')).show();
  }
}

// Save plan
async function savePlan() {
  const id = document.getElementById('planId').value;
  const name = document.getElementById('planName').value;
  const description = document.getElementById('planDescription').value;
  const questionsLimit = parseInt(document.getElementById('planQuestionsLimit').value);
  const price = parseFloat(document.getElementById('planPrice').value);
  const paypalPlanId = document.getElementById('planPaypalId').value;

  if (!name || !description || !questionsLimit || !price) {
    showMessage('All fields required', 'warning');
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/admin/plans`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ id, name, description, questionsLimit, price, paypalPlanId })
    });
    const data = await response.json();
    if (data.success) {
      showMessage('Plan saved', 'success');
      bootstrap.Modal.getInstance(document.getElementById('addPlanModal')).hide();
      document.getElementById('addPlanForm').reset();
      document.getElementById('planId').value = '';
      document.getElementById('planModalTitle').textContent = 'Add New Plan';
      loadPlans();
    } else {
      showMessage(data.message, 'danger');
    }
  } catch (error) {
    showMessage('Error saving plan', 'danger');
  }
}

// Toggle plan status
async function togglePlan(planId, isActive) {
  if (!confirm(`Toggle plan status to ${isActive ? 'inactive' : 'active'}?`)) return;

  try {
    const response = await fetch(`${API_BASE}/admin/plans/${planId}/toggle`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ isActive: !isActive })
    });
    const data = await response.json();
    if (data.success) {
      showMessage('Plan status updated', 'success');
      loadPlans();
    }
  } catch (error) {
    showMessage('Error updating plan status', 'danger');
  }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  loadUsers();
  loadPlans();
  loadPayments();

  // Tab change
  document.querySelectorAll('.nav-link').forEach(tab => {
    tab.addEventListener('shown.bs.tab', (e) => {
      const target = e.target.getAttribute('data-bs-target');
      if (target === '#users') loadUsers();
      if (target === '#plans') loadPlans();
      if (target === '#payments') loadPayments();
    });
  });
});
