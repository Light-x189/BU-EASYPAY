function getMonthName(monthNumber) {
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  if (monthNumber === 1) {
    return months[0];
  } else if (monthNumber === 2) {
    return months[1];
  } else if (monthNumber === 3) {
    return months[2];
  } else if (monthNumber === 4) {
    return months[3];
  } else if (monthNumber === 5) {
    return months[4];
  } else if (monthNumber === 6) {
    return months[5];
  } else if (monthNumber === 7) {
    return months[6];
  } else if (monthNumber === 8) {
    return months[7];
  } else if (monthNumber === 9) {
    return months[8];
  } else if (monthNumber === 10) {
    return months[9];
  } else if (monthNumber === 11) {
    return months[10];
  } else if (monthNumber === 12) {
    return months[11];
  } else {
    return "Invalid Month";
  }
}

module.exports = getMonthName;