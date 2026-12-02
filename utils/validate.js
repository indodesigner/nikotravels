export const validate = ({
  name,
  phone,
  email,
  date,
  noOfAdults,
}) => {
  const errors = {};

  if (!name || typeof name !== "string" || name.trim() === "") {
    errors.name = "Name is required";
  }

  const normalizedPhone =
    typeof phone === "string" ? phone.replace(/[\s()-]/g, "") : "";
  if (!normalizedPhone) {
    errors.phone = "Phone number is required";
  } else if (!/^\d{10,11}$/.test(normalizedPhone)) {
    errors.phone =
      "Invalid phone number. Please enter a 10 to 11-digit number.";
  }

  if (!email || typeof email !== "string" || email.trim() === "") {
    errors.email = "Email is required";
  } else if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email.trim())) {
    errors.email = "Invalid email address";
  }

  if (!date || typeof date !== "string" || date.trim() === "") {
    errors.date = "Please pick a date";
  }

  const adultsValid =
    noOfAdults === "10+" ||
    (noOfAdults !== "" &&
      noOfAdults !== null &&
      noOfAdults !== undefined &&
      !Number.isNaN(Number(noOfAdults)) &&
      Number(noOfAdults) >= 1);
  if (!adultsValid) {
    errors.noOfAdults = "Number of travelers required";
  }

  return errors;
};
