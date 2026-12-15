// The 36 states of Nigeria + the Federal Capital Territory (FCT, Abuja).
// This is the single source of truth: the backend validates with it, and it is sent to the
// frontend through GET /api/meta so the popup and the sign-up form show the same list.
export const states = [
    "Abia",
    "Adamawa",
    "Akwa Ibom",
    "Anambra",
    "Bauchi",
    "Bayelsa",
    "Benue",
    "Borno",
    "Cross River",
    "Delta",
    "Ebonyi",
    "Edo",
    "Ekiti",
    "Enugu",
    "FCT (Abuja)",
    "Gombe",
    "Imo",
    "Jigawa",
    "Kaduna",
    "Kano",
    "Katsina",
    "Kebbi",
    "Kogi",
    "Kwara",
    "Lagos",
    "Nasarawa",
    "Niger",
    "Ogun",
    "Ondo",
    "Osun",
    "Oyo",
    "Plateau",
    "Rivers",
    "Sokoto",
    "Taraba",
    "Yobe",
    "Zamfara",
]

// True only if the value is exactly one of the names above.
// The typeof check matters: without it, weird values like an object or a number
// could reach the database instead of clean text.
export const isValidState = (state) => typeof state === "string" && states.includes(state)