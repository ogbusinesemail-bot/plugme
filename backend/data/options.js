// Everything that defines the SECTIONS (tabs) of PlugMe lives here, in one place.
// The backend validates posts with it, and sends it to the frontend through GET /api/meta,
// so the forms and the validation can never disagree.
export const SECTIONS = {
    marketplace: {
        label: "Marketplace",
        categories: [
            "Phones & Gadgets",
            "Laptops & Computers",
            "Electronics",
            "Fashion",
            "Books & Stationery",
            "Home & Hostel Items",
            "Sports & Hobbies",
            "Other",
        ],
    },
    accommodation: {
        label: "Accommodation",
        categories: ["Single Room", "Self Contain", "Shared Apartment", "Flat & Share", "Shortlet", "Other"],
    },
    food: {
        label: "Food",
        categories: ["Meals", "Snacks", "Drinks", "Baking & Cakes", "Groceries", "Other"],
    },
    events: {
        label: "Events",
        categories: ["Party", "Academic", "Religious", "Sports", "Career", "Social", "Other"],
    },
    jobs: {
        label: "Jobs",
        categories: ["Internship", "Part-time", "Full-time", "Freelance", "Volunteer"],
    },
    services: {
        label: "Services",
        categories: [
            "Repairs & Technical",
            "Beauty & Hair",
            "Fashion & Tailoring",
            "Tutoring",
            "Design & Tech",
            "Photography",
            "Laundry & Cleaning",
            "Other",
        ],
    },
    transport: {
        label: "Transport",
        categories: ["Rides", "Drop-offs", "Bike", "Bus & Shuttle", "Car for Rent", "Other"],
    },
}

export const SECTION_KEYS = Object.keys(SECTIONS)

// A creator's year of study
export const LEVELS = ["100", "200", "300", "400", "500", "600", "Postgraduate"]

// The two kinds of category profile a creator can have on their profile page
export const PROFILE_KINDS = ["individual", "business"]