// ==========================================
// BUS SEAT RESERVATION SYSTEM - JAVASCRIPT
// ==========================================

// === CONFIGURATION & CONSTANTS ===
const CONFIG = {
  STANDARD_PRICE: 250,
  PREMIUM_PRICE: 300,
  TOTAL_SEATS: 40,
  PREMIUM_SEATS: 4,
  STORAGE_KEY: 'busReservationBookings',
  MAX_RECENT_BOOKINGS: 10,
  PROMO_CODES: {
    'SAVE10': 0.10,
    'SAVE20': 0.20
  },
  PHONE_REGEX: /^[0-9]{10}$/,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
};

// === DOM ELEMENT REFERENCES ===
const DOM = {
  // Forms
  journeyForm: document.getElementById('journeyForm'),
  bookingForm: document.getElementById('bookingForm'),
  
  // Journey Section
  fromCityInput: document.getElementById('fromCity'),
  toCityInput: document.getElementById('toCity'),
  journeyDateInput: document.getElementById('journeyDate'),
  journeyDisplay: document.getElementById('journeyDisplay'),
  changeJourneyBtn: document.getElementById('changeJourneyBtn'),
  
  // Seat Section
  seatGrid: document.getElementById('seatGrid'),
  selectedSeatsDisplay: document.getElementById('selectedSeatsDisplay'),
  passengerCount: document.getElementById('passengerCount'),
  totalPriceDisplay: document.getElementById('totalPriceDisplay'),
  clearSeatsBtn: document.getElementById('clearSeatsBtn'),
  proceedToBookingBtn: document.getElementById('proceedToBookingBtn'),
  
  // Booking Section
  passengerName: document.getElementById('passengerName'),
  passengerPhone: document.getElementById('passengerPhone'),
  passengerEmail: document.getElementById('passengerEmail'),
  bookingSummaryJourney: document.getElementById('bookingSummaryJourney'),
  bookingSummarySeats: document.getElementById('bookingSummarySeats'),
  bookingSummaryCount: document.getElementById('bookingSummaryCount'),
  bookingSummaryPrice: document.getElementById('bookingSummaryPrice'),
  paymentMethod: document.getElementById('paymentMethod'),
  promoCode: document.getElementById('promoCode'),
  paymentAmount: document.getElementById('paymentAmount'),
  subtotal: document.getElementById('subtotal'),
  discountAmount: document.getElementById('discountAmount'),
  totalDue: document.getElementById('totalDue'),
  backToSeatsBtn: document.getElementById('backToSeatsBtn'),
  
  // Confirmation Section
  confirmJourney: document.getElementById('confirmJourney'),
  confirmDate: document.getElementById('confirmDate'),
  confirmName: document.getElementById('confirmName'),
  confirmPhone: document.getElementById('confirmPhone'),
  confirmEmail: document.getElementById('confirmEmail'),
  confirmSeats: document.getElementById('confirmSeats'),
  confirmPassengers: document.getElementById('confirmPassengers'),
  confirmMethod: document.getElementById('confirmMethod'),
  confirmSubtotal: document.getElementById('confirmSubtotal'),
  confirmDiscount: document.getElementById('confirmDiscount'),
  confirmTotalPaid: document.getElementById('confirmTotalPaid'),
  confirmBookingRef: document.getElementById('confirmBookingRef'),
  printReceiptBtn: document.getElementById('printReceiptBtn'),
  newBookingBtn: document.getElementById('newBookingBtn'),
  
  // Bookings List
  bookingsList: document.getElementById('bookingsList')
};

// === APPLICATION STATE ===
const STATE = {
  selectedSeats: new Set(),
  bookedSeats: new Set(),
  journeyData: null,
  currentBooking: null
};

// === Initialize ===
document.addEventListener('DOMContentLoaded', () => {
  initializeSeats();
  loadBookedSeats();
  setupEventListeners();
  displayBookings();
  setMinDate();
});

// === Helper Functions ===
function formatCurrency(amount) {
  return parseFloat(amount).toFixed(2);
}

function getSeatPrice(seatNumber) {
  return seatNumber <= 4 ? CONFIG.PREMIUM_PRICE : CONFIG.STANDARD_PRICE;
}

function formatDateString(dateString) {
  // Parse YYYY-MM-DD format safely without timezone issues
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function setMinDate() {
  const today = new Date().toISOString().split('T')[0];
  DOM.journeyDateInput.min = today;
}

function generateBookingReference() {
  return 'BUS' + Date.now().toString().slice(-8) + Math.random().toString(36).substring(2, 5).toUpperCase();
}

// === Seat Management ===
function initializeSeats() {
  DOM.seatGrid.innerHTML = '';
  for (let i = 1; i <= CONFIG.TOTAL_SEATS; i++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = i;
    button.className = `seat ${i <= 4 ? 'premium' : 'available'}`;
    button.dataset.seat = i;

    if (STATE.bookedSeats.has(i)) {
      button.classList.remove('available', 'premium');
      button.classList.add('booked');
      button.disabled = true;
    }

    button.addEventListener('click', () => toggleSeatSelection(i, button));
    DOM.seatGrid.appendChild(button);
  }
}

function toggleSeatSelection(seatNumber, button) {
  if (button.classList.contains('booked')) return;

  if (STATE.selectedSeats.has(seatNumber)) {
    STATE.selectedSeats.delete(seatNumber);
    button.classList.remove('selected');
  } else {
    STATE.selectedSeats.add(seatNumber);
    button.classList.add('selected');
  }

  updateSeatSummary();
}

function updateSeatSummary() {
  const seatsArray = Array.from(STATE.selectedSeats).sort((a, b) => a - b);
  const count = STATE.selectedSeats.size;
  const total = calculateTotal();

  document.getElementById('selectedSeatsDisplay').textContent = 
    count === 0 ? 'None' : seatsArray.join(', ');
  document.getElementById('passengerCount').textContent = count;
  document.getElementById('totalPriceDisplay').textContent = formatCurrency(total);
  document.getElementById('proceedToBookingBtn').disabled = count === 0;
}

function calculateTotal() {
  let total = 0;
  STATE.selectedSeats.forEach(seat => {
    total += getSeatPrice(seat);
  });
  return total;
}

// === Storage Management ===
function getBackendUrl() {
  return '/BusBackend/api/bookings';
}

function loadBookedSeatsLocal() {
  const stored = localStorage.getItem(CONFIG.STORAGE_KEY);
  if (stored) {
    try {
      const bookings = JSON.parse(stored);
      Object.values(bookings).forEach(booking => {
        const seatNum = booking.seatNumber;
        STATE.bookedSeats.add(seatNum);
      });
      initializeSeats();
    } catch (error) {
      console.error('Error loading booked seats:', error);
    }
  }
}

function loadBookedSeats() {
  if (!STATE.journeyData) {
    loadBookedSeatsLocal();
    return;
  }

  const url = `${getBackendUrl()}?from=${encodeURIComponent(STATE.journeyData.from)}&to=${encodeURIComponent(STATE.journeyData.to)}&date=${encodeURIComponent(STATE.journeyData.date)}`;

  fetch(url)
    .then(response => {
      if (!response.ok) {
        throw new Error('Server unavailable');
      }
      return response.json();
    })
    .then(data => {
      if (Array.isArray(data.bookedSeats)) {
        STATE.bookedSeats.clear();
        data.bookedSeats.forEach(seat => STATE.bookedSeats.add(Number(seat)));
        initializeSeats();
      } else {
        loadBookedSeatsLocal();
      }
    })
    .catch(error => {
      console.warn('Booking API unavailable, loading local bookings:', error);
      loadBookedSeatsLocal();
    });
}

function saveBooking(bookingData) {
  const stored = localStorage.getItem(CONFIG.STORAGE_KEY) || '{}';
  const bookings = JSON.parse(stored);
  const seatNum = bookingData.seatNumber;
  bookings[seatNum] = bookingData;
  localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(bookings));
}

function saveBookingServer(bookingData) {
  const payload = new URLSearchParams({
    passengerName: bookingData.passengerName,
    passengerPhone: bookingData.passengerPhone,
    passengerEmail: bookingData.passengerEmail,
    paymentMethod: bookingData.paymentMethod,
    promoCode: bookingData.promoCode,
    subtotal: bookingData.subtotal,
    discount: bookingData.discount,
    totalPaid: bookingData.paymentAmount,
    journeyFrom: bookingData.journey.from,
    journeyTo: bookingData.journey.to,
    journeyDate: bookingData.journey.date,
    seatNumbers: bookingData.seats.join(',')
  });

  return fetch(getBackendUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: payload
  }).then(response => {
    if (!response.ok) {
      throw new Error('Failed to save booking to server');
    }
    return response.json();
  });
}

function finalizeBooking(seatsArray, bookingRef, name, phone, email, method, promoCode, subtotal, discount, paymentAmount) {
  seatsArray.forEach(seatNumber => {
    const bookingData = {
      bookingReference: bookingRef,
      passengerName: name,
      passengerPhone: phone,
      passengerEmail: email,
      seatNumber: seatNumber,
      paymentMethod: method,
      promoCode: promoCode || 'None',
      subtotal: formatCurrency(subtotal),
      discount: formatCurrency(discount),
      paymentAmount: formatCurrency(paymentAmount),
      journey: STATE.journeyData,
      bookedAt: new Date().toISOString()
    };

    saveBooking(bookingData);
    STATE.bookedSeats.add(seatNumber);
  });

  STATE.currentBooking = {
    name,
    phone,
    email,
    seats: seatsArray,
    method,
    subtotal: formatCurrency(subtotal),
    discount: formatCurrency(discount),
    paymentAmount: formatCurrency(paymentAmount),
    bookingRef,
    date: STATE.journeyData.date,
    journey: `${STATE.journeyData.from} → ${STATE.journeyData.to}`
  };

  showConfirmation();
  displayBookings();
}

function displayBookings() {
  const stored = localStorage.getItem(CONFIG.STORAGE_KEY);
  if (!stored) {
    DOM.bookingsList.innerHTML = '<p class="empty-state">No bookings yet</p>';
    return;
  }

  try {
    const bookings = JSON.parse(stored);
    const bookingEntries = Object.values(bookings).sort((a, b) => 
      new Date(b.bookedAt) - new Date(a.bookedAt)
    );

    if (bookingEntries.length === 0) {
      DOM.bookingsList.innerHTML = '<p class="empty-state">No bookings yet</p>';
      return;
    }

    DOM.bookingsList.innerHTML = bookingEntries
      .slice(0, 10)
      .map(booking => `
        <div class="booking-item">
          <div><strong>${booking.passengerName}</strong> - Seat ${booking.seatNumber}</div>
          <div>${booking.journey.from} → ${booking.journey.to}</div>
          <div>₹${formatCurrency(booking.paymentAmount)} (${booking.paymentMethod})</div>
          <div style="color: #aaa; font-size: 11px;">${new Date(booking.bookedAt).toLocaleDateString()}</div>
        </div>
      `)
      .join('');
  } catch (error) {
    console.error('Error displaying bookings:', error);
  }
}

// === Form Navigation ===
function showSection(sectionId) {
  document.querySelectorAll('.section').forEach(s => s.classList.add('hidden', 'remove'));
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById(sectionId).classList.add('active');
  document.getElementById(sectionId).classList.remove('hidden');
  window.scrollTo(0, 0);
}

function handleJourneySubmit(e) {
  e.preventDefault();
  
  const dateValue = DOM.journeyDateInput.value;
  
  // Validate date is not empty
  if (!dateValue) {
    alert('Please select a date');
    return;
  }
  
  // Validate date is not in the past
  const selectedDate = new Date(dateValue);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  if (selectedDate < today) {
    alert('Please select a date in the future');
    return;
  }
  
  STATE.journeyData = {
    from: DOM.fromCityInput.value.trim(),
    to: DOM.toCityInput.value.trim(),
    date: dateValue
  };

  const fromDate = formatDateString(STATE.journeyData.date);

  document.getElementById('journeyDisplay').textContent = 
    `${STATE.journeyData.from} → ${STATE.journeyData.to} on ${fromDate}`;

  STATE.selectedSeats.clear();
  initializeSeats();
  loadBookedSeats();
  updateSeatSummary();
  showSection('seatSection');
}

function handleChangeJourney() {
  STATE.selectedSeats.clear();
  initializeSeats();
  updateSeatSummary();
  showSection('journeySection');
}

function handleProceedToBooking() {
  if (STATE.selectedSeats.size === 0) {
    alert('Please select at least one seat');
    return;
  }

  const seatsArray = Array.from(STATE.selectedSeats).sort((a, b) => a - b);
  const subtotal = calculateTotal();
  const journeyDisplay = `${STATE.journeyData.from} → ${STATE.journeyData.to}`;

  document.getElementById('bookingSummaryJourney').textContent = journeyDisplay;
  document.getElementById('bookingSummarySeats').textContent = seatsArray.join(', ');
  document.getElementById('bookingSummaryCount').textContent = STATE.selectedSeats.size;
  document.getElementById('bookingSummaryPrice').textContent = formatCurrency(subtotal);
  
  document.getElementById('subtotal').textContent = formatCurrency(subtotal);
  document.getElementById('discountAmount').textContent = '0.00';
  document.getElementById('totalDue').textContent = formatCurrency(subtotal);
  document.getElementById('paymentAmount').value = formatCurrency(subtotal);

  // Reset form
  DOM.passengerName.value = '';
  DOM.passengerPhone.value = '';
  DOM.passengerEmail.value = '';
  DOM.paymentMethod.value = '';
  DOM.promoCode.value = '';

  showSection('bookingSection');
}

function handleBackToSeats() {
  showSection('seatSection');
}

function handlePromoCodeChange() {
  const subtotal = calculateTotal();
  const promoCode = DOM.promoCode.value.trim().toUpperCase();
  let discount = 0;

  if (CONFIG.PROMO_CODES[promoCode]) {
    discount = subtotal * CONFIG.PROMO_CODES[promoCode];
  }

  const total = subtotal - discount;
  document.getElementById('discountAmount').textContent = formatCurrency(discount);
  document.getElementById('totalDue').textContent = formatCurrency(total);
  document.getElementById('paymentAmount').value = formatCurrency(total);
}

function handleBookingSubmit(e) {
  e.preventDefault();

  const name = DOM.passengerName.value.trim();
  const phone = DOM.passengerPhone.value.trim();
  const email = DOM.passengerEmail.value.trim();
  const method = DOM.paymentMethod.value;
  const promoCode = DOM.promoCode.value.trim().toUpperCase();
  const paymentAmount = parseFloat(DOM.paymentAmount.value);

  if (!name || !phone || !email) {
    alert('Please fill in all passenger details');
    return;
  }

  if (!method) {
    alert('Please select a payment method');
    return;
  }

  const subtotal = calculateTotal();
  const discount = CONFIG.PROMO_CODES[promoCode] ? subtotal * CONFIG.PROMO_CODES[promoCode] : 0;
  const totalDue = subtotal - discount;

  if (paymentAmount < totalDue) {
    alert(`Payment amount must be at least ₹${formatCurrency(totalDue)}`);
    return;
  }

  // Save each seat booking
  const seatsArray = Array.from(STATE.selectedSeats).sort((a, b) => a - b);
  const bookingPayload = {
    passengerName: name,
    passengerPhone: phone,
    passengerEmail: email,
    paymentMethod: method,
    promoCode: promoCode || 'None',
    subtotal: formatCurrency(subtotal),
    discount: formatCurrency(discount),
    paymentAmount: formatCurrency(paymentAmount),
    journey: STATE.journeyData,
    seats: seatsArray
  };

  saveBookingServer(bookingPayload)
    .then(result => {
      const bookingRef = result.bookingRef || generateBookingReference();
      finalizeBooking(seatsArray, bookingRef, name, phone, email, method, bookingPayload.promoCode, subtotal, discount, paymentAmount);
    })
    .catch(error => {
      console.warn('Backend booking failed:', error);
      const bookingRef = generateBookingReference();
      alert('Server unavailable, booking saved locally.');
      finalizeBooking(seatsArray, bookingRef, name, phone, email, method, bookingPayload.promoCode, subtotal, discount, paymentAmount);
    });
}

function showConfirmation() {
  const fromDate = formatDateString(STATE.currentBooking.date);

  document.getElementById('confirmJourney').textContent = STATE.currentBooking.journey;
  document.getElementById('confirmDate').textContent = fromDate;
  document.getElementById('confirmName').textContent = STATE.currentBooking.name;
  document.getElementById('confirmPhone').textContent = STATE.currentBooking.phone;
  document.getElementById('confirmEmail').textContent = STATE.currentBooking.email;
  document.getElementById('confirmSeats').textContent = STATE.currentBooking.seats.join(', ');
  document.getElementById('confirmPassengers').textContent = STATE.currentBooking.seats.length;
  document.getElementById('confirmMethod').textContent = STATE.currentBooking.method;
  document.getElementById('confirmSubtotal').textContent = STATE.currentBooking.subtotal;
  document.getElementById('confirmDiscount').textContent = STATE.currentBooking.discount;
  document.getElementById('confirmTotalPaid').textContent = STATE.currentBooking.paymentAmount;
  document.getElementById('confirmBookingRef').textContent = STATE.currentBooking.bookingRef;

  STATE.selectedSeats.clear();
  showSection('confirmationSection');
}

function handlePrintReceipt() {
  const content = `
    ═══════════════════════════════════════════════════
                    BOOKING RECEIPT
    ═══════════════════════════════════════════════════
    
    Booking Reference: ${STATE.currentBooking.bookingRef}
    
    JOURNEY DETAILS:
    Route: ${STATE.currentBooking.journey}
    Date: ${formatDateString(STATE.currentBooking.date)}
    
    PASSENGER DETAILS:
    Name: ${STATE.currentBooking.name}
    Phone: ${STATE.currentBooking.phone}
    Email: ${STATE.currentBooking.email}
    
    BOOKING DETAILS:
    Seat Numbers: ${STATE.currentBooking.seats.join(', ')}
    Number of Seats: ${STATE.currentBooking.seats.length}
    
    PAYMENT DETAILS:
    Subtotal: ₹${STATE.currentBooking.subtotal}
    Discount: ₹${STATE.currentBooking.discount}
    Total Paid: ₹${STATE.currentBooking.paymentAmount}
    Payment Method: ${STATE.currentBooking.method}
    
    ═══════════════════════════════════════════════════
    Thank you for your booking!
    ═══════════════════════════════════════════════════
  `;

  const printWindow = window.open('', '', 'width=600,height=700');
  printWindow.document.write(`
    <pre style="font-family: monospace; font-size: 12px; line-height: 1.6;">
    ${content}
    </pre>
  `);
  printWindow.document.close();
  printWindow.print();
}

function handleNewBooking() {
  STATE.selectedSeats.clear();
  STATE.journeyData = null;
  STATE.currentBooking = null;
  
  DOM.fromCityInput.value = '';
  DOM.toCityInput.value = '';
  DOM.journeyDateInput.value = '';
  
  initializeSeats();
  updateSeatSummary();
  showSection('journeySection');
}

// === Event Listeners ===
function setupEventListeners() {
  DOM.journeyForm.addEventListener('submit', handleJourneySubmit);
  document.getElementById('changeJourneyBtn').addEventListener('click', handleChangeJourney);
  document.getElementById('proceedToBookingBtn').addEventListener('click', handleProceedToBooking);
  DOM.backToSeatsBtn.addEventListener('click', handleBackToSeats);
  document.getElementById('clearSeatsBtn').addEventListener('click', () => {
    STATE.selectedSeats.clear();
    initializeSeats();
    updateSeatSummary();
  });
  DOM.promoCode.addEventListener('input', handlePromoCodeChange);
  DOM.bookingForm.addEventListener('submit', handleBookingSubmit);
  document.getElementById('printReceiptBtn').addEventListener('click', handlePrintReceipt);
  document.getElementById('newBookingBtn').addEventListener('click', handleNewBooking);
}