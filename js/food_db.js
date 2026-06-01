/**
 * Blood Sugar Monitoring App - Glycemic Food Database
 * Covers multiple food groups with GI, GL, nutrition, serving suggestions, and alternatives.
 */

const FOOD_DATABASE = [
  // --- FRUITS ---
  {
    id: "apple",
    name: "Apple",
    category: "Fruits",
    status: "Recommended", // Recommended, Moderate, Avoid
    gi: 39,
    gl: 5,
    servingSize: "1 medium (150g)",
    suggestedQty: "1 fruit per meal",
    nutrition: { carbs: "19g", fiber: "4.4g", protein: "0.3g", fat: "0.2g", calories: 95 },
    alternatives: [],
    explanation: "Rich in fiber and water, apples have a low Glycemic Index. The pectin fiber slows down carbohydrate digestion and absorption, preventing sudden blood sugar spikes."
  },
  {
    id: "mango",
    name: "Mango",
    category: "Fruits",
    status: "Moderate",
    gi: 56,
    gl: 9,
    servingSize: "1/2 cup sliced (80g)",
    suggestedQty: "Limit to 1/2 small mango per day",
    nutrition: { carbs: "15g", fiber: "1.6g", protein: "0.8g", fat: "0.4g", calories: 60 },
    alternatives: ["Apple", "Strawberries", "Blueberries"],
    explanation: "Mangoes contain natural sugars that can elevate blood glucose if eaten in large portions. Eating them in moderation, preferably paired with protein or healthy fats, helps stabilize absorption."
  },
  {
    id: "watermelon",
    name: "Watermelon",
    category: "Fruits",
    status: "Moderate",
    gi: 72,
    gl: 4,
    servingSize: "1 cup diced (150g)",
    suggestedQty: "Max 1 cup",
    nutrition: { carbs: "11g", fiber: "0.6g", protein: "0.9g", fat: "0.2g", calories: 46 },
    alternatives: ["Strawberries", "Raspberries"],
    explanation: "Although watermelon has a high Glycemic Index (72), its water content is extremely high, making its Glycemic Load low (4) per typical serving. Portion control is essential."
  },
  {
    id: "berries",
    name: "Strawberries / Blueberries",
    category: "Fruits",
    status: "Recommended",
    gi: 30,
    gl: 2,
    servingSize: "1 cup (150g)",
    suggestedQty: "1 cup per meal",
    nutrition: { carbs: "12g", fiber: "3g", protein: "1g", fat: "0.4g", calories: 50 },
    alternatives: [],
    explanation: "Berries are powerhouses of antioxidants and fiber. They have a very low GI and GL, making them one of the best fruit choices for diabetes and blood sugar regulation."
  },

  // --- VEGETABLES ---
  {
    id: "spinach",
    name: "Spinach & Leafy Greens",
    category: "Vegetables",
    status: "Recommended",
    gi: 15,
    gl: 0,
    servingSize: "2 cups raw (60g)",
    suggestedQty: "Unlimited",
    nutrition: { carbs: "2g", fiber: "1.4g", protein: "1.7g", fat: "0.2g", calories: 14 },
    alternatives: [],
    explanation: "Leafy greens contain virtually no impact on blood glucose while delivering massive doses of magnesium, vitamins, and fiber, which actively improve insulin sensitivity."
  },
  {
    id: "broccoli",
    name: "Broccoli",
    category: "Vegetables",
    status: "Recommended",
    gi: 15,
    gl: 1,
    servingSize: "1 cup chopped (90g)",
    suggestedQty: "Unlimited",
    nutrition: { carbs: "6g", fiber: "2.4g", protein: "2.6g", fat: "0.3g", calories: 31 },
    alternatives: [],
    explanation: "Contains sulforaphane, which has properties that can help protect blood vessels from damage related to high blood sugar and improve long-term glycemic control."
  },
  {
    id: "carrots",
    name: "Carrots (Raw or Steamed)",
    category: "Vegetables",
    status: "Recommended",
    gi: 39,
    gl: 2,
    servingSize: "1 medium (60g)",
    suggestedQty: "1 to 2 medium carrots",
    nutrition: { carbs: "6g", fiber: "1.7g", protein: "0.6g", fat: "0.1g", calories: 25 },
    alternatives: [],
    explanation: "Raw or lightly cooked carrots have a low GI. They contain beta-carotene and dietary fiber that slows sugar breakdown without causing rapid rises."
  },
  {
    id: "sweet_potato",
    name: "Sweet Potato (Boiled)",
    category: "Vegetables",
    status: "Moderate",
    gi: 44,
    gl: 11,
    servingSize: "1 medium boiled (110g)",
    suggestedQty: "1 small sweet potato",
    nutrition: { carbs: "24g", fiber: "3.8g", protein: "2g", fat: "0.1g", calories: 100 },
    alternatives: ["Broccoli", "Cauliflower Mash"],
    explanation: "Boiled sweet potatoes have a moderate GI and are far superior to regular white potatoes. They provide complex carbs and fiber, but portions should be monitored."
  },

  // --- JUICES ---
  {
    id: "packaged_juice",
    name: "Sugary Packaged Juice",
    category: "Juices",
    status: "Avoid",
    gi: 66,
    gl: 12,
    servingSize: "1 glass (200ml)",
    suggestedQty: "Avoid completely unless treating low blood sugar",
    nutrition: { carbs: "26g", fiber: "0.2g", protein: "0.5g", fat: "0.1g", calories: 110 },
    alternatives: ["Unsweetened Lemon Water", "Whole Apple", "Infused Water"],
    explanation: "Lacks the dietary fiber found in whole fruits, causing liquid fructose and glucose to absorb rapidly. This leads to immediate, severe blood sugar spikes and places stress on the pancreas."
  },
  {
    id: "fresh_orange_juice",
    name: "Fresh Squeezed Orange Juice",
    category: "Juices",
    status: "Avoid",
    gi: 50,
    gl: 10,
    servingSize: "1 glass (200ml)",
    suggestedQty: "Prefer whole oranges instead",
    nutrition: { carbs: "21g", fiber: "0.5g", protein: "1.4g", fat: "0.2g", calories: 95 },
    alternatives: ["Whole Orange", "Lemon-Lime Water"],
    explanation: "Even without added sugar, squeezing removes the beneficial structural pulp (fiber). The body digests the natural sugars almost instantly, spiking blood glucose rapidly."
  },
  {
    id: "green_juice",
    name: "Unsweetened Green Veggie Juice",
    category: "Juices",
    status: "Recommended",
    gi: 20,
    gl: 1,
    servingSize: "1 glass (250ml)",
    suggestedQty: "1 glass",
    nutrition: { carbs: "5g", fiber: "1.5g", protein: "2g", fat: "0.2g", calories: 30 },
    alternatives: [],
    explanation: "Made primarily from cucumbers, celery, spinach, and parsley. It provides deep hydration and micronutrients with practically no impact on blood glucose."
  },
  {
    id: "lemon_water",
    name: "Unsweetened Lemon Water",
    category: "Juices",
    status: "Recommended",
    gi: 15,
    gl: 0,
    servingSize: "1 glass (250ml)",
    suggestedQty: "Unlimited",
    nutrition: { carbs: "1g", fiber: "0.1g", protein: "0.1g", fat: "0g", calories: 5 },
    alternatives: [],
    explanation: "Zero added sugars. Citric acid from fresh lemons may help slow down starch digestion when consumed with meals, assisting in managing post-meal spikes."
  },

  // --- RICE & GRAINS ---
  {
    id: "white_rice",
    name: "White Jasmine/Basmati Rice",
    category: "Rice",
    status: "Avoid",
    gi: 73,
    gl: 22,
    servingSize: "1 cup cooked (150g)",
    suggestedQty: "Limit to 1/2 cup max if eaten, paired with plenty of fiber and protein",
    nutrition: { carbs: "45g", fiber: "0.6g", protein: "4.2g", fat: "0.4g", calories: 205 },
    alternatives: ["Brown Rice", "Quinoa", "Cauliflower Rice"],
    explanation: "Highly processed grain with the outer bran and germ layers removed. It acts like simple sugar in the gut, breaking down rapidly and causing steep post-meal blood sugar surges."
  },
  {
    id: "brown_rice",
    name: "Brown Rice",
    category: "Rice",
    status: "Moderate",
    gi: 55,
    gl: 11,
    servingSize: "1/2 cup cooked (75g)",
    suggestedQty: "1/2 cup per meal",
    nutrition: { carbs: "22g", fiber: "1.8g", protein: "2.3g", fat: "0.8g", calories: 108 },
    alternatives: ["Quinoa", "Cauliflower Rice"],
    explanation: "Retains its natural fiber, which slows digestion compared to white rice. However, it is still high in carbohydrates, meaning portion control remains highly important."
  },
  {
    id: "cauliflower_rice",
    name: "Cauliflower Rice",
    category: "Rice",
    status: "Recommended",
    gi: 15,
    gl: 0,
    servingSize: "1 cup (100g)",
    suggestedQty: "Unlimited",
    nutrition: { carbs: "4g", fiber: "2g", protein: "2g", fat: "0.3g", calories: 25 },
    alternatives: [],
    explanation: "An exceptional low-carb substitute for grain-based rice. It has virtually no glycemic impact and adds dietary fiber, vitamins, and minerals to the meal."
  },
  {
    id: "quinoa",
    name: "Quinoa",
    category: "Rice",
    status: "Recommended",
    gi: 53,
    gl: 9,
    servingSize: "1/2 cup cooked (90g)",
    suggestedQty: "1/2 to 2/3 cup",
    nutrition: { carbs: "20g", fiber: "2.6g", protein: "4g", fat: "1.8g", calories: 111 },
    alternatives: [],
    explanation: "A complete protein source containing high amounts of fiber and protein. This combination significantly blunts glucose absorption, keeping levels steady."
  },

  // --- BREADS ---
  {
    id: "white_bread",
    name: "White Sandwich Bread",
    category: "Bread",
    status: "Avoid",
    gi: 75,
    gl: 11,
    servingSize: "1 slice (30g)",
    suggestedQty: "Avoid or substitute",
    nutrition: { carbs: "15g", fiber: "0.6g", protein: "2.7g", fat: "1g", calories: 75 },
    alternatives: ["Whole Wheat Bread", "Sourdough Bread", "Lettuce Wraps"],
    explanation: "Made from refined flour which is instantly hydrolyzed into glucose during digestion. Eating white bread is equivalent to eating simple sugar in terms of glycemic acceleration."
  },
  {
    id: "whole_wheat_bread",
    name: "Whole Wheat Bread",
    category: "Bread",
    status: "Moderate",
    gi: 54,
    gl: 6,
    servingSize: "1 slice (30g)",
    suggestedQty: "1 slice per meal",
    nutrition: { carbs: "12g", fiber: "1.9g", protein: "3.6g", fat: "0.9g", calories: 69 },
    alternatives: ["Sourdough Bread"],
    explanation: "Contains whole grains which provide fiber, B vitamins, and slow digestion. However, commercial whole wheat can still have added sugars; check labels."
  },
  {
    id: "sourdough_bread",
    name: "Artisanal Sourdough Bread",
    category: "Bread",
    status: "Moderate",
    gi: 54,
    gl: 7,
    servingSize: "1 medium slice (40g)",
    suggestedQty: "1 slice",
    nutrition: { carbs: "20g", fiber: "1.2g", protein: "4g", fat: "0.5g", calories: 100 },
    alternatives: [],
    explanation: "The wild yeast fermentation process produces organic acids that slow down starch digestion and delay stomach emptying, resulting in a lower post-meal glucose peak."
  },

  // --- SNACKS ---
  {
    id: "mixed_nuts",
    name: "Mixed Nuts (Almonds, Walnuts)",
    category: "Snacks",
    status: "Recommended",
    gi: 15,
    gl: 0,
    servingSize: "1 small handful (30g)",
    suggestedQty: "1 handful",
    nutrition: { carbs: "6g", fiber: "3g", protein: "6g", fat: "15g", calories: 170 },
    alternatives: [],
    explanation: "Nuts are packed with plant proteins, healthy fats, and fiber. They have negligible glycemic impact and help lower the glycemic response of foods eaten alongside them."
  },
  {
    id: "potato_chips",
    name: "Processed Potato Chips",
    category: "Snacks",
    status: "Avoid",
    gi: 80,
    gl: 12,
    servingSize: "1 small bag (30g)",
    suggestedQty: "Avoid completely",
    nutrition: { carbs: "16g", fiber: "1.2g", protein: "2g", fat: "10g", calories: 150 },
    alternatives: ["Baked Kale Chips", "Mixed Nuts", "Celery with Peanut Butter"],
    explanation: "High in simple starches (which convert rapidly to glucose) and unhealthy trans/saturated fats. Chips increase inflammation and worsen insulin resistance."
  },
  {
    id: "dark_chocolate",
    name: "Dark Chocolate (70%+ Cacao)",
    category: "Snacks",
    status: "Recommended",
    gi: 23,
    gl: 1,
    servingSize: "2 squares (20g)",
    suggestedQty: "1-2 squares",
    nutrition: { carbs: "9g", fiber: "2g", protein: "1.5g", fat: "8g", calories: 120 },
    alternatives: [],
    explanation: "High cacao dark chocolate contains flavonoids that improve insulin sensitivity. It has low sugar and high healthy fats, making it a safe sweet treat."
  },
  {
    id: "popcorn",
    name: "Air-Popped Popcorn",
    category: "Snacks",
    status: "Moderate",
    gi: 55,
    gl: 6,
    servingSize: "2 cups (16g)",
    suggestedQty: "Max 2 cups (no butter or caramel)",
    nutrition: { carbs: "12g", fiber: "2.3g", protein: "2g", fat: "0.6g", calories: 60 },
    alternatives: ["Mixed Nuts"],
    explanation: "A whole grain snack with good fiber. If air-popped without sugar coatings, it has a moderate glycemic response. Portions should be kept under control."
  },

  // --- FAST FOOD ---
  {
    id: "cheeseburger",
    name: "Fast Food Cheeseburger",
    category: "Fast Food",
    status: "Avoid",
    gi: 65,
    gl: 18,
    servingSize: "1 burger (150g)",
    suggestedQty: "Avoid or eat bun-less",
    nutrition: { carbs: "32g", fiber: "1.5g", protein: "20g", fat: "14g", calories: 350 },
    alternatives: ["Grilled Chicken Salad", "Bun-less Lettuce Wrap Burger"],
    explanation: "The combination of a refined white bun, sugary sauces (ketchup), and fatty processed meat leads to high blood sugar and prolonged insulin spikes."
  },
  {
    id: "french_fries",
    name: "French Fries",
    category: "Fast Food",
    status: "Avoid",
    gi: 75,
    gl: 20,
    servingSize: "Medium portion (110g)",
    suggestedQty: "Avoid completely",
    nutrition: { carbs: "48g", fiber: "4g", protein: "4g", fat: "17g", calories: 365 },
    alternatives: ["Side Salad", "Roasted Zucchini Fries"],
    explanation: "Deep-fried starches are high in calories and simple carbohydrates. They absorb extremely fast and elevate blood lipids, degrading vascular health."
  },
  {
    id: "pizza",
    name: "Pepperoni Pizza (Thin Crust)",
    category: "Fast Food",
    status: "Avoid",
    gi: 60,
    gl: 17,
    servingSize: "1 slice (100g)",
    suggestedQty: "Limit to 1 slice max + large green salad",
    nutrition: { carbs: "30g", fiber: "1.8g", protein: "12g", fat: "11g", calories: 270 },
    alternatives: ["Cauliflower Crust Pizza", "Grilled Chicken with Veggies"],
    explanation: "Refined flour dough coupled with processed meats raises glucose levels and causes a secondary fat-induced spike hours after consumption."
  },
  {
    id: "glazed_donut",
    name: "Glazed Donut",
    category: "Fast Food",
    status: "Avoid",
    gi: 76,
    gl: 17,
    servingSize: "1 donut (60g)",
    suggestedQty: "Avoid completely",
    nutrition: { carbs: "31g", fiber: "0.8g", protein: "3g", fat: "12g", calories: 250 },
    alternatives: ["Oatmeal with Cinnamon", "Greek Yogurt with Berries"],
    explanation: "A combination of fried white dough and simple sugar glaze. It causes an immediate, massive glucose spike, followed by a severe insulin crash, leading to fatigue and hunger."
  },

  // --- HOMEMADE MEALS ---
  {
    id: "lentil_soup",
    name: "Lentil Soup (Dal / Shurba)",
    category: "Homemade Meals",
    status: "Recommended",
    gi: 32,
    gl: 5,
    servingSize: "1 bowl (250ml)",
    suggestedQty: "1 to 1.5 bowls",
    nutrition: { carbs: "22g", fiber: "8g", protein: "9g", fat: "2g", calories: 150 },
    alternatives: [],
    explanation: "Lentils are loaded with soluble fiber and complex carbohydrates. Soluble fiber creates a gel-like texture in the intestines that significantly delays glucose absorption."
  },
  {
    id: "chicken_salad",
    name: "Grilled Chicken Salad (Olive Oil)",
    category: "Homemade Meals",
    status: "Recommended",
    gi: 10,
    gl: 0,
    servingSize: "1 large plate (350g)",
    suggestedQty: "1 plate",
    nutrition: { carbs: "8g", fiber: "3.5g", protein: "35g", fat: "16g", calories: 310 },
    alternatives: [],
    explanation: "Lean protein from chicken, fiber from veggies, and healthy monounsaturated fat from olive oil. Slows digestion, preserves muscle mass, and keeps glucose perfectly flat."
  },
  {
    id: "oatmeal",
    name: "Rolled Oats (Plain)",
    category: "Homemade Meals",
    status: "Recommended",
    gi: 50,
    gl: 8,
    servingSize: "1 cup cooked (150g)",
    suggestedQty: "1 cup, sweetened with cinnamon, no sugar",
    nutrition: { carbs: "27g", fiber: "4g", protein: "5g", fat: "2.5g", calories: 150 },
    alternatives: [],
    explanation: "Contains beta-glucan, a soluble fiber that improves insulin response and lowers blood sugar levels. Avoid instant oats as they are processed and spike sugar faster."
  },
  {
    id: "roti",
    name: "Whole Wheat Roti / Flatbread",
    category: "Homemade Meals",
    status: "Moderate",
    gi: 52,
    gl: 7,
    servingSize: "1 medium (40g)",
    suggestedQty: "1 to 2 rotis",
    nutrition: { carbs: "18g", fiber: "3g", protein: "3.5g", fat: "0.5g", calories: 90 },
    alternatives: ["Lettuce Wraps"],
    explanation: "An unleavened bread made from whole wheat flour. Provides stable energy, but total carbohydrate intake can add up quickly if eaten in large numbers."
  },
  {
    id: "white_pasta",
    name: "White Flour Pasta (Cooked)",
    category: "Homemade Meals",
    status: "Avoid",
    gi: 60,
    gl: 18,
    servingSize: "1 cup cooked (140g)",
    suggestedQty: "Avoid or restrict to 1/2 cup cooked, al dente",
    nutrition: { carbs: "43g", fiber: "2g", protein: "7g", fat: "1g", calories: 220 },
    alternatives: ["Zucchini Noodles (Zoodles)", "Chickpea Pasta", "Whole Wheat Pasta"],
    explanation: "Refined flour pasta digests quickly. Cooking it soft increases its GI. Opting for whole wheat pasta or cooking it 'al dente' helps, but zoodles are the best low-carb choice."
  },
  {
    id: "chickpea_curry",
    name: "Chickpea Curry (Chana Masala)",
    category: "Homemade Meals",
    status: "Recommended",
    gi: 28,
    gl: 6,
    servingSize: "1 cup (180g)",
    suggestedQty: "1 cup",
    nutrition: { carbs: "25g", fiber: "7g", protein: "7g", fat: "4g", calories: 180 },
    alternatives: [],
    explanation: "Chickpeas contain high amounts of plant-based protein and dietary fiber, which slows down the digestion of starch and prevents rapid post-meal sugar peaks."
  }
];
