import { fetch } from "undici";
import type { WeatherPayload, WeatherCondition } from "../../types.js";

// [country_code, country_name, city_name, lat, lon, timezone]
const LOCATIONS: Array<[string, string, string, number, number, string]> = [
  // ── United States ──────────────────────────────────────────────
  ["US","United States","New York",         40.71, -74.01,"America/New_York"],
  ["US","United States","Los Angeles",      34.05,-118.24,"America/Los_Angeles"],
  ["US","United States","Chicago",          41.85, -87.65,"America/Chicago"],
  ["US","United States","Houston",          29.76, -95.37,"America/Chicago"],
  ["US","United States","Phoenix",          33.45,-112.07,"America/Phoenix"],
  ["US","United States","Philadelphia",     39.95, -75.16,"America/New_York"],
  ["US","United States","San Antonio",      29.42, -98.49,"America/Chicago"],
  ["US","United States","San Diego",        32.72,-117.15,"America/Los_Angeles"],
  ["US","United States","Dallas",           32.78, -96.80,"America/Chicago"],
  ["US","United States","San Jose",         37.34,-121.89,"America/Los_Angeles"],
  ["US","United States","Austin",           30.27, -97.74,"America/Chicago"],
  ["US","United States","Jacksonville",     30.33, -81.66,"America/New_York"],
  ["US","United States","Fort Worth",       32.75, -97.33,"America/Chicago"],
  ["US","United States","Columbus",         39.96, -82.99,"America/New_York"],
  ["US","United States","Charlotte",        35.23, -80.84,"America/New_York"],
  ["US","United States","Indianapolis",     39.77, -86.16,"America/Indiana/Indianapolis"],
  ["US","United States","San Francisco",    37.77,-122.42,"America/Los_Angeles"],
  ["US","United States","Seattle",          47.61,-122.33,"America/Los_Angeles"],
  ["US","United States","Denver",           39.74,-104.98,"America/Denver"],
  ["US","United States","Miami",            25.77, -80.19,"America/New_York"],
  ["US","United States","Atlanta",          33.75, -84.39,"America/New_York"],
  ["US","United States","Minneapolis",      44.98, -93.27,"America/Chicago"],
  ["US","United States","Portland",         45.52,-122.68,"America/Los_Angeles"],
  ["US","United States","Las Vegas",        36.17,-115.14,"America/Los_Angeles"],
  ["US","United States","Boston",           42.36, -71.06,"America/New_York"],
  ["US","United States","Detroit",          42.33, -83.05,"America/Detroit"],
  ["US","United States","Memphis",          35.15, -90.05,"America/Chicago"],
  ["US","United States","Baltimore",        39.29, -76.61,"America/New_York"],
  ["US","United States","Washington DC",    38.91, -77.04,"America/New_York"],
  ["US","United States","Honolulu",         21.31,-157.86,"Pacific/Honolulu"],
  ["US","United States","Anchorage",        61.22,-149.90,"America/Anchorage"],
  // ── Canada ─────────────────────────────────────────────────────
  ["CA","Canada","Toronto",                 43.70, -79.42,"America/Toronto"],
  ["CA","Canada","Montreal",                45.51, -73.55,"America/Toronto"],
  ["CA","Canada","Vancouver",               49.25,-123.12,"America/Vancouver"],
  ["CA","Canada","Calgary",                 51.05,-114.07,"America/Edmonton"],
  ["CA","Canada","Edmonton",                53.55,-113.47,"America/Edmonton"],
  ["CA","Canada","Ottawa",                  45.42, -75.69,"America/Toronto"],
  ["CA","Canada","Winnipeg",                49.90, -97.14,"America/Winnipeg"],
  ["CA","Canada","Quebec City",             46.81, -71.21,"America/Toronto"],
  // ── United Kingdom ─────────────────────────────────────────────
  ["GB","United Kingdom","London",          51.51,  -0.13,"Europe/London"],
  ["GB","United Kingdom","Birmingham",      52.48,  -1.90,"Europe/London"],
  ["GB","United Kingdom","Manchester",      53.48,  -2.24,"Europe/London"],
  ["GB","United Kingdom","Glasgow",         55.86,  -4.25,"Europe/London"],
  ["GB","United Kingdom","Leeds",           53.80,  -1.55,"Europe/London"],
  ["GB","United Kingdom","Edinburgh",       55.95,  -3.19,"Europe/London"],
  ["GB","United Kingdom","Liverpool",       53.41,  -2.98,"Europe/London"],
  ["GB","United Kingdom","Bristol",         51.45,  -2.60,"Europe/London"],
  // ── Germany ────────────────────────────────────────────────────
  ["DE","Germany","Berlin",                 52.52,  13.40,"Europe/Berlin"],
  ["DE","Germany","Hamburg",                53.57,  10.02,"Europe/Berlin"],
  ["DE","Germany","Munich",                 48.14,  11.58,"Europe/Berlin"],
  ["DE","Germany","Cologne",                50.94,   6.96,"Europe/Berlin"],
  ["DE","Germany","Frankfurt",              50.11,   8.68,"Europe/Berlin"],
  ["DE","Germany","Stuttgart",              48.78,   9.18,"Europe/Berlin"],
  ["DE","Germany","Düsseldorf",             51.23,   6.78,"Europe/Berlin"],
  ["DE","Germany","Leipzig",                51.34,  12.37,"Europe/Berlin"],
  // ── France ─────────────────────────────────────────────────────
  ["FR","France","Paris",                   48.85,   2.35,"Europe/Paris"],
  ["FR","France","Marseille",               43.30,   5.37,"Europe/Paris"],
  ["FR","France","Lyon",                    45.75,   4.85,"Europe/Paris"],
  ["FR","France","Toulouse",                43.60,   1.44,"Europe/Paris"],
  ["FR","France","Nice",                    43.71,   7.26,"Europe/Paris"],
  ["FR","France","Nantes",                  47.22,  -1.55,"Europe/Paris"],
  ["FR","France","Bordeaux",                44.84,  -0.58,"Europe/Paris"],
  // ── Italy ──────────────────────────────────────────────────────
  ["IT","Italy","Rome",                     41.90,  12.48,"Europe/Rome"],
  ["IT","Italy","Milan",                    45.47,   9.19,"Europe/Rome"],
  ["IT","Italy","Naples",                   40.85,  14.27,"Europe/Rome"],
  ["IT","Italy","Turin",                    45.07,   7.69,"Europe/Rome"],
  ["IT","Italy","Palermo",                  38.11,  13.35,"Europe/Rome"],
  ["IT","Italy","Florence",                 43.77,  11.26,"Europe/Rome"],
  ["IT","Italy","Venice",                   45.44,  12.34,"Europe/Rome"],
  // ── Spain ──────────────────────────────────────────────────────
  ["ES","Spain","Madrid",                   40.42,  -3.70,"Europe/Madrid"],
  ["ES","Spain","Barcelona",                41.39,   2.16,"Europe/Madrid"],
  ["ES","Spain","Valencia",                 39.47,  -0.38,"Europe/Madrid"],
  ["ES","Spain","Seville",                  37.39,  -5.99,"Europe/Madrid"],
  ["ES","Spain","Zaragoza",                 41.65,  -0.88,"Europe/Madrid"],
  ["ES","Spain","Bilbao",                   43.26,  -2.94,"Europe/Madrid"],
  // ── Russia ─────────────────────────────────────────────────────
  ["RU","Russia","Moscow",                  55.75,  37.62,"Europe/Moscow"],
  ["RU","Russia","St. Petersburg",          59.93,  30.32,"Europe/Moscow"],
  ["RU","Russia","Novosibirsk",             55.04,  82.93,"Asia/Novosibirsk"],
  ["RU","Russia","Yekaterinburg",           56.84,  60.60,"Asia/Yekaterinburg"],
  ["RU","Russia","Nizhny Novgorod",         56.33,  43.99,"Europe/Moscow"],
  ["RU","Russia","Kazan",                   55.78,  49.12,"Europe/Moscow"],
  ["RU","Russia","Chelyabinsk",             55.16,  61.40,"Asia/Yekaterinburg"],
  ["RU","Russia","Omsk",                    54.99,  73.37,"Asia/Omsk"],
  ["RU","Russia","Samara",                  53.20,  50.15,"Europe/Samara"],
  ["RU","Russia","Vladivostok",             43.12, 131.90,"Asia/Vladivostok"],
  // ── China ──────────────────────────────────────────────────────
  ["CN","China","Beijing",                  39.91, 116.39,"Asia/Shanghai"],
  ["CN","China","Shanghai",                 31.23, 121.47,"Asia/Shanghai"],
  ["CN","China","Guangzhou",                23.13, 113.26,"Asia/Shanghai"],
  ["CN","China","Shenzhen",                 22.54, 114.06,"Asia/Shanghai"],
  ["CN","China","Chengdu",                  30.57, 104.07,"Asia/Shanghai"],
  ["CN","China","Tianjin",                  39.14, 117.18,"Asia/Shanghai"],
  ["CN","China","Wuhan",                    30.58, 114.27,"Asia/Shanghai"],
  ["CN","China","Xi'an",                    34.27, 108.93,"Asia/Shanghai"],
  ["CN","China","Hangzhou",                 30.27, 120.15,"Asia/Shanghai"],
  ["CN","China","Nanjing",                  32.06, 118.80,"Asia/Shanghai"],
  ["CN","China","Chongqing",                29.56, 106.55,"Asia/Shanghai"],
  ["CN","China","Harbin",                   45.75, 126.63,"Asia/Shanghai"],
  ["CN","China","Kunming",                  25.05, 102.73,"Asia/Shanghai"],
  ["CN","China","Urumqi",                   43.82,  87.62,"Asia/Urumqi"],
  // ── Japan ──────────────────────────────────────────────────────
  ["JP","Japan","Tokyo",                    35.69, 139.69,"Asia/Tokyo"],
  ["JP","Japan","Osaka",                    34.69, 135.50,"Asia/Tokyo"],
  ["JP","Japan","Nagoya",                   35.18, 136.91,"Asia/Tokyo"],
  ["JP","Japan","Sapporo",                  43.06, 141.35,"Asia/Tokyo"],
  ["JP","Japan","Fukuoka",                  33.60, 130.42,"Asia/Tokyo"],
  ["JP","Japan","Kobe",                     34.69, 135.19,"Asia/Tokyo"],
  ["JP","Japan","Kyoto",                    35.01, 135.77,"Asia/Tokyo"],
  ["JP","Japan","Sendai",                   38.27, 140.87,"Asia/Tokyo"],
  ["JP","Japan","Hiroshima",                34.39, 132.45,"Asia/Tokyo"],
  // ── South Korea ────────────────────────────────────────────────
  ["KR","South Korea","Seoul",              37.57, 126.98,"Asia/Seoul"],
  ["KR","South Korea","Busan",              35.10, 129.03,"Asia/Seoul"],
  ["KR","South Korea","Incheon",            37.46, 126.71,"Asia/Seoul"],
  ["KR","South Korea","Daegu",              35.87, 128.60,"Asia/Seoul"],
  ["KR","South Korea","Daejeon",            36.35, 127.38,"Asia/Seoul"],
  ["KR","South Korea","Gwangju",            35.16, 126.85,"Asia/Seoul"],
  // ── India ──────────────────────────────────────────────────────
  ["IN","India","New Delhi",                28.61,  77.21,"Asia/Kolkata"],
  ["IN","India","Mumbai",                   19.08,  72.88,"Asia/Kolkata"],
  ["IN","India","Bangalore",                12.97,  77.59,"Asia/Kolkata"],
  ["IN","India","Hyderabad",                17.38,  78.47,"Asia/Kolkata"],
  ["IN","India","Chennai",                  13.08,  80.27,"Asia/Kolkata"],
  ["IN","India","Kolkata",                  22.57,  88.36,"Asia/Kolkata"],
  ["IN","India","Pune",                     18.52,  73.86,"Asia/Kolkata"],
  ["IN","India","Ahmedabad",                23.03,  72.58,"Asia/Kolkata"],
  ["IN","India","Jaipur",                   26.91,  75.79,"Asia/Kolkata"],
  ["IN","India","Surat",                    21.17,  72.83,"Asia/Kolkata"],
  ["IN","India","Lucknow",                  26.85,  80.95,"Asia/Kolkata"],
  ["IN","India","Kanpur",                   26.47,  80.33,"Asia/Kolkata"],
  // ── Australia ──────────────────────────────────────────────────
  ["AU","Australia","Sydney",              -33.87, 151.21,"Australia/Sydney"],
  ["AU","Australia","Melbourne",           -37.81, 144.96,"Australia/Melbourne"],
  ["AU","Australia","Brisbane",            -27.47, 153.02,"Australia/Brisbane"],
  ["AU","Australia","Perth",               -31.95, 115.86,"Australia/Perth"],
  ["AU","Australia","Adelaide",            -34.93, 138.60,"Australia/Adelaide"],
  ["AU","Australia","Gold Coast",          -28.02, 153.43,"Australia/Brisbane"],
  ["AU","Australia","Newcastle",           -32.93, 151.78,"Australia/Sydney"],
  ["AU","Australia","Canberra",            -35.28, 149.13,"Australia/Sydney"],
  ["AU","Australia","Darwin",              -12.46, 130.84,"Australia/Darwin"],
  ["AU","Australia","Hobart",              -42.88, 147.32,"Australia/Hobart"],
  // ── Brazil ─────────────────────────────────────────────────────
  ["BR","Brazil","São Paulo",              -23.55, -46.63,"America/Sao_Paulo"],
  ["BR","Brazil","Rio de Janeiro",         -22.91, -43.17,"America/Sao_Paulo"],
  ["BR","Brazil","Brasília",               -15.78, -47.93,"America/Sao_Paulo"],
  ["BR","Brazil","Salvador",               -12.97, -38.50,"America/Bahia"],
  ["BR","Brazil","Fortaleza",               -3.72, -38.54,"America/Fortaleza"],
  ["BR","Brazil","Belo Horizonte",         -19.92, -43.94,"America/Sao_Paulo"],
  ["BR","Brazil","Manaus",                  -3.10, -60.02,"America/Manaus"],
  ["BR","Brazil","Curitiba",               -25.43, -49.27,"America/Sao_Paulo"],
  ["BR","Brazil","Recife",                  -8.05, -34.88,"America/Recife"],
  ["BR","Brazil","Porto Alegre",           -30.03, -51.23,"America/Sao_Paulo"],
  // ── Mexico ─────────────────────────────────────────────────────
  ["MX","Mexico","Mexico City",             19.43, -99.13,"America/Mexico_City"],
  ["MX","Mexico","Guadalajara",             20.67,-103.35,"America/Mexico_City"],
  ["MX","Mexico","Monterrey",               25.67,-100.31,"America/Mexico_City"],
  ["MX","Mexico","Puebla",                  19.04, -98.20,"America/Mexico_City"],
  ["MX","Mexico","Tijuana",                 32.53,-117.04,"America/Tijuana"],
  ["MX","Mexico","León",                    21.12,-101.68,"America/Mexico_City"],
  ["MX","Mexico","Cancún",                  21.16, -86.85,"America/Cancun"],
  // ── Argentina ──────────────────────────────────────────────────
  ["AR","Argentina","Buenos Aires",        -34.60, -58.38,"America/Argentina/Buenos_Aires"],
  ["AR","Argentina","Córdoba",             -31.42, -64.19,"America/Argentina/Buenos_Aires"],
  ["AR","Argentina","Rosario",             -32.95, -60.67,"America/Argentina/Buenos_Aires"],
  ["AR","Argentina","Mendoza",             -32.89, -68.85,"America/Argentina/Mendoza"],
  ["AR","Argentina","Mar del Plata",       -38.00, -57.56,"America/Argentina/Buenos_Aires"],
  // ── Colombia ───────────────────────────────────────────────────
  ["CO","Colombia","Bogotá",                 4.71, -74.07,"America/Bogota"],
  ["CO","Colombia","Medellín",               6.25, -75.56,"America/Bogota"],
  ["CO","Colombia","Cali",                   3.44, -76.52,"America/Bogota"],
  ["CO","Colombia","Barranquilla",           10.96, -74.80,"America/Bogota"],
  // ── Chile ──────────────────────────────────────────────────────
  ["CL","Chile","Santiago",                -33.45, -70.67,"America/Santiago"],
  ["CL","Chile","Valparaíso",              -33.04, -71.62,"America/Santiago"],
  ["CL","Chile","Concepción",              -36.83, -73.05,"America/Santiago"],
  // ── Peru ───────────────────────────────────────────────────────
  ["PE","Peru","Lima",                     -12.05, -77.04,"America/Lima"],
  ["PE","Peru","Arequipa",                 -16.41, -71.54,"America/Lima"],
  // ── South Africa ───────────────────────────────────────────────
  ["ZA","South Africa","Johannesburg",     -26.20,  28.04,"Africa/Johannesburg"],
  ["ZA","South Africa","Cape Town",        -33.93,  18.42,"Africa/Johannesburg"],
  ["ZA","South Africa","Durban",           -29.86,  31.03,"Africa/Johannesburg"],
  ["ZA","South Africa","Pretoria",         -25.75,  28.19,"Africa/Johannesburg"],
  // ── Nigeria ────────────────────────────────────────────────────
  ["NG","Nigeria","Lagos",                   6.45,   3.40,"Africa/Lagos"],
  ["NG","Nigeria","Abuja",                   9.05,   7.49,"Africa/Lagos"],
  ["NG","Nigeria","Kano",                   12.00,   8.52,"Africa/Lagos"],
  ["NG","Nigeria","Ibadan",                  7.38,   3.90,"Africa/Lagos"],
  ["NG","Nigeria","Port Harcourt",           4.77,   7.01,"Africa/Lagos"],
  // ── Egypt ──────────────────────────────────────────────────────
  ["EG","Egypt","Cairo",                    30.06,  31.25,"Africa/Cairo"],
  ["EG","Egypt","Alexandria",               31.20,  29.92,"Africa/Cairo"],
  ["EG","Egypt","Giza",                     30.01,  31.21,"Africa/Cairo"],
  ["EG","Egypt","Luxor",                    25.69,  32.64,"Africa/Cairo"],
  // ── Kenya ──────────────────────────────────────────────────────
  ["KE","Kenya","Nairobi",                  -1.29,  36.82,"Africa/Nairobi"],
  ["KE","Kenya","Mombasa",                  -4.05,  39.66,"Africa/Nairobi"],
  // ── Ethiopia ───────────────────────────────────────────────────
  ["ET","Ethiopia","Addis Ababa",            9.03,  38.74,"Africa/Addis_Ababa"],
  // ── Ghana ──────────────────────────────────────────────────────
  ["GH","Ghana","Accra",                     5.55,  -0.20,"Africa/Accra"],
  // ── Tanzania ───────────────────────────────────────────────────
  ["TZ","Tanzania","Dar es Salaam",         -6.80,  39.27,"Africa/Dar_es_Salaam"],
  // ── Morocco ────────────────────────────────────────────────────
  ["MA","Morocco","Casablanca",             33.59,  -7.62,"Africa/Casablanca"],
  ["MA","Morocco","Rabat",                  34.02,  -6.83,"Africa/Casablanca"],
  ["MA","Morocco","Marrakech",              31.63,  -7.99,"Africa/Casablanca"],
  // ── Turkey ─────────────────────────────────────────────────────
  ["TR","Turkey","Istanbul",                41.01,  28.95,"Europe/Istanbul"],
  ["TR","Turkey","Ankara",                  39.93,  32.85,"Europe/Istanbul"],
  ["TR","Turkey","Izmir",                   38.42,  27.14,"Europe/Istanbul"],
  ["TR","Turkey","Bursa",                   40.19,  29.06,"Europe/Istanbul"],
  ["TR","Turkey","Antalya",                 36.89,  30.71,"Europe/Istanbul"],
  // ── Saudi Arabia ───────────────────────────────────────────────
  ["SA","Saudi Arabia","Riyadh",            24.69,  46.72,"Asia/Riyadh"],
  ["SA","Saudi Arabia","Jeddah",            21.49,  39.19,"Asia/Riyadh"],
  ["SA","Saudi Arabia","Mecca",             21.43,  39.83,"Asia/Riyadh"],
  ["SA","Saudi Arabia","Medina",            24.47,  39.61,"Asia/Riyadh"],
  ["SA","Saudi Arabia","Dammam",            26.43,  50.10,"Asia/Riyadh"],
  // ── UAE ────────────────────────────────────────────────────────
  ["AE","UAE","Dubai",                      25.20,  55.27,"Asia/Dubai"],
  ["AE","UAE","Abu Dhabi",                  24.47,  54.37,"Asia/Dubai"],
  ["AE","UAE","Sharjah",                    25.36,  55.39,"Asia/Dubai"],
  // ── Iran ───────────────────────────────────────────────────────
  ["IR","Iran","Tehran",                    35.69,  51.39,"Asia/Tehran"],
  ["IR","Iran","Mashhad",                   36.31,  59.60,"Asia/Tehran"],
  ["IR","Iran","Isfahan",                   32.65,  51.67,"Asia/Tehran"],
  ["IR","Iran","Tabriz",                    38.07,  46.30,"Asia/Tehran"],
  // ── Iraq ───────────────────────────────────────────────────────
  ["IQ","Iraq","Baghdad",                   33.34,  44.40,"Asia/Baghdad"],
  ["IQ","Iraq","Basra",                     30.51,  47.78,"Asia/Baghdad"],
  // ── Pakistan ───────────────────────────────────────────────────
  ["PK","Pakistan","Karachi",               24.86,  67.01,"Asia/Karachi"],
  ["PK","Pakistan","Lahore",                31.56,  74.34,"Asia/Karachi"],
  ["PK","Pakistan","Islamabad",             33.72,  73.04,"Asia/Karachi"],
  ["PK","Pakistan","Faisalabad",            31.42,  73.09,"Asia/Karachi"],
  ["PK","Pakistan","Rawalpindi",            33.60,  73.04,"Asia/Karachi"],
  // ── Bangladesh ─────────────────────────────────────────────────
  ["BD","Bangladesh","Dhaka",               23.72,  90.41,"Asia/Dhaka"],
  ["BD","Bangladesh","Chittagong",          22.36,  91.80,"Asia/Dhaka"],
  // ── Indonesia ──────────────────────────────────────────────────
  ["ID","Indonesia","Jakarta",              -6.21, 106.85,"Asia/Jakarta"],
  ["ID","Indonesia","Surabaya",             -7.25, 112.75,"Asia/Jakarta"],
  ["ID","Indonesia","Bandung",              -6.92, 107.61,"Asia/Jakarta"],
  ["ID","Indonesia","Medan",                 3.59,  98.67,"Asia/Jakarta"],
  ["ID","Indonesia","Bali",                 -8.67, 115.22,"Asia/Makassar"],
  ["ID","Indonesia","Makassar",             -5.13, 119.41,"Asia/Makassar"],
  // ── Philippines ────────────────────────────────────────────────
  ["PH","Philippines","Manila",             14.60, 120.98,"Asia/Manila"],
  ["PH","Philippines","Quezon City",        14.68, 121.03,"Asia/Manila"],
  ["PH","Philippines","Cebu",               10.32, 123.90,"Asia/Manila"],
  ["PH","Philippines","Davao",               7.07, 125.61,"Asia/Manila"],
  // ── Vietnam ────────────────────────────────────────────────────
  ["VN","Vietnam","Hanoi",                  21.03, 105.85,"Asia/Ho_Chi_Minh"],
  ["VN","Vietnam","Ho Chi Minh City",       10.82, 106.63,"Asia/Ho_Chi_Minh"],
  ["VN","Vietnam","Da Nang",                16.07, 108.22,"Asia/Ho_Chi_Minh"],
  ["VN","Vietnam","Haiphong",               20.86, 106.68,"Asia/Ho_Chi_Minh"],
  // ── Thailand ───────────────────────────────────────────────────
  ["TH","Thailand","Bangkok",               13.75, 100.52,"Asia/Bangkok"],
  ["TH","Thailand","Chiang Mai",            18.79,  98.98,"Asia/Bangkok"],
  ["TH","Thailand","Phuket",                 7.88,  98.39,"Asia/Bangkok"],
  ["TH","Thailand","Pattaya",               12.93, 100.88,"Asia/Bangkok"],
  // ── Malaysia ───────────────────────────────────────────────────
  ["MY","Malaysia","Kuala Lumpur",           3.14, 101.69,"Asia/Kuala_Lumpur"],
  ["MY","Malaysia","George Town",            5.41, 100.34,"Asia/Kuala_Lumpur"],
  ["MY","Malaysia","Johor Bahru",            1.47, 103.76,"Asia/Kuala_Lumpur"],
  // ── Singapore ──────────────────────────────────────────────────
  ["SG","Singapore","Singapore",             1.35, 103.82,"Asia/Singapore"],
  // ── Myanmar ────────────────────────────────────────────────────
  ["MM","Myanmar","Yangon",                  16.87,  96.15,"Asia/Rangoon"],
  ["MM","Myanmar","Mandalay",               21.98,  96.08,"Asia/Rangoon"],
  // ── Sri Lanka ──────────────────────────────────────────────────
  ["LK","Sri Lanka","Colombo",               6.93,  79.86,"Asia/Colombo"],
  // ── Nepal ──────────────────────────────────────────────────────
  ["NP","Nepal","Kathmandu",                27.72,  85.32,"Asia/Kathmandu"],
  // ── Netherlands ────────────────────────────────────────────────
  ["NL","Netherlands","Amsterdam",          52.37,   4.90,"Europe/Amsterdam"],
  ["NL","Netherlands","Rotterdam",          51.93,   4.48,"Europe/Amsterdam"],
  ["NL","Netherlands","The Hague",          52.08,   4.31,"Europe/Amsterdam"],
  // ── Belgium ────────────────────────────────────────────────────
  ["BE","Belgium","Brussels",               50.85,   4.35,"Europe/Brussels"],
  ["BE","Belgium","Antwerp",                51.22,   4.40,"Europe/Brussels"],
  // ── Switzerland ────────────────────────────────────────────────
  ["CH","Switzerland","Zurich",             47.38,   8.54,"Europe/Zurich"],
  ["CH","Switzerland","Geneva",             46.20,   6.15,"Europe/Zurich"],
  ["CH","Switzerland","Bern",               46.95,   7.45,"Europe/Zurich"],
  // ── Austria ────────────────────────────────────────────────────
  ["AT","Austria","Vienna",                 48.21,  16.37,"Europe/Vienna"],
  ["AT","Austria","Graz",                   47.07,  15.44,"Europe/Vienna"],
  // ── Poland ─────────────────────────────────────────────────────
  ["PL","Poland","Warsaw",                  52.23,  21.01,"Europe/Warsaw"],
  ["PL","Poland","Kraków",                  50.06,  19.94,"Europe/Warsaw"],
  ["PL","Poland","Łódź",                    51.76,  19.46,"Europe/Warsaw"],
  ["PL","Poland","Wrocław",                 51.11,  17.04,"Europe/Warsaw"],
  // ── Sweden ─────────────────────────────────────────────────────
  ["SE","Sweden","Stockholm",               59.33,  18.07,"Europe/Stockholm"],
  ["SE","Sweden","Gothenburg",              57.71,  11.97,"Europe/Stockholm"],
  ["SE","Sweden","Malmö",                   55.61,  13.00,"Europe/Stockholm"],
  // ── Norway ─────────────────────────────────────────────────────
  ["NO","Norway","Oslo",                    59.91,  10.75,"Europe/Oslo"],
  ["NO","Norway","Bergen",                  60.39,   5.33,"Europe/Oslo"],
  // ── Denmark ────────────────────────────────────────────────────
  ["DK","Denmark","Copenhagen",             55.68,  12.57,"Europe/Copenhagen"],
  // ── Finland ────────────────────────────────────────────────────
  ["FI","Finland","Helsinki",               60.17,  24.94,"Europe/Helsinki"],
  // ── Portugal ───────────────────────────────────────────────────
  ["PT","Portugal","Lisbon",                38.72,  -9.14,"Europe/Lisbon"],
  ["PT","Portugal","Porto",                 41.16,  -8.63,"Europe/Lisbon"],
  // ── Greece ─────────────────────────────────────────────────────
  ["GR","Greece","Athens",                  37.98,  23.73,"Europe/Athens"],
  ["GR","Greece","Thessaloniki",            40.64,  22.94,"Europe/Athens"],
  // ── Czech Republic ─────────────────────────────────────────────
  ["CZ","Czech Republic","Prague",          50.08,  14.44,"Europe/Prague"],
  ["CZ","Czech Republic","Brno",            49.20,  16.61,"Europe/Prague"],
  // ── Hungary ────────────────────────────────────────────────────
  ["HU","Hungary","Budapest",               47.50,  19.04,"Europe/Budapest"],
  // ── Romania ────────────────────────────────────────────────────
  ["RO","Romania","Bucharest",              44.43,  26.10,"Europe/Bucharest"],
  ["RO","Romania","Cluj-Napoca",            46.77,  23.59,"Europe/Bucharest"],
  // ── Ukraine ────────────────────────────────────────────────────
  ["UA","Ukraine","Kyiv",                   50.45,  30.52,"Europe/Kiev"],
  ["UA","Ukraine","Kharkiv",                49.99,  36.23,"Europe/Kiev"],
  ["UA","Ukraine","Odesa",                  46.48,  30.73,"Europe/Kiev"],
  // ── Israel ─────────────────────────────────────────────────────
  ["IL","Israel","Tel Aviv",                32.08,  34.78,"Asia/Jerusalem"],
  ["IL","Israel","Jerusalem",               31.77,  35.22,"Asia/Jerusalem"],
  ["IL","Israel","Haifa",                   32.82,  34.99,"Asia/Jerusalem"],
  // ── Kazakhstan ─────────────────────────────────────────────────
  ["KZ","Kazakhstan","Almaty",              43.25,  76.95,"Asia/Almaty"],
  ["KZ","Kazakhstan","Astana",              51.18,  71.45,"Asia/Almaty"],
  // ── Uzbekistan ─────────────────────────────────────────────────
  ["UZ","Uzbekistan","Tashkent",            41.30,  69.24,"Asia/Tashkent"],
  // ── New Zealand ────────────────────────────────────────────────
  ["NZ","New Zealand","Auckland",          -36.87, 174.77,"Pacific/Auckland"],
  ["NZ","New Zealand","Wellington",        -41.29, 174.78,"Pacific/Auckland"],
  ["NZ","New Zealand","Christchurch",      -43.53, 172.64,"Pacific/Auckland"],
  // ── Taiwan ─────────────────────────────────────────────────────
  ["TW","Taiwan","Taipei",                  25.05, 121.53,"Asia/Taipei"],
  ["TW","Taiwan","Kaohsiung",               22.63, 120.30,"Asia/Taipei"],
  // ── Hong Kong ──────────────────────────────────────────────────
  ["HK","Hong Kong","Hong Kong",            22.32, 114.17,"Asia/Hong_Kong"],
  // ── Venezuela ──────────────────────────────────────────────────
  ["VE","Venezuela","Caracas",              10.50, -66.92,"America/Caracas"],
  ["VE","Venezuela","Maracaibo",            10.63, -71.64,"America/Caracas"],
  // ── Cuba ───────────────────────────────────────────────────────
  ["CU","Cuba","Havana",                    23.13, -82.38,"America/Havana"],
  // ── Ecuador ────────────────────────────────────────────────────
  ["EC","Ecuador","Quito",                  -0.23, -78.52,"America/Guayaquil"],
  ["EC","Ecuador","Guayaquil",              -2.19, -79.89,"America/Guayaquil"],
  // ── Bolivia ────────────────────────────────────────────────────
  ["BO","Bolivia","La Paz",                -16.50, -68.15,"America/La_Paz"],
  // ── Paraguay ───────────────────────────────────────────────────
  ["PY","Paraguay","Asunción",             -25.29, -57.65,"America/Asuncion"],
  // ── Uruguay ────────────────────────────────────────────────────
  ["UY","Uruguay","Montevideo",            -34.91, -56.19,"America/Montevideo"],
  // ── Algeria ────────────────────────────────────────────────────
  ["DZ","Algeria","Algiers",                36.74,   3.06,"Africa/Algiers"],
  ["DZ","Algeria","Oran",                   35.70,  -0.63,"Africa/Algiers"],
  // ── Tunisia ────────────────────────────────────────────────────
  ["TN","Tunisia","Tunis",                  36.82,  10.17,"Africa/Tunis"],
  // ── Libya ──────────────────────────────────────────────────────
  ["LY","Libya","Tripoli",                  32.90,  13.18,"Africa/Tripoli"],
  // ── Sudan ──────────────────────────────────────────────────────
  ["SD","Sudan","Khartoum",                 15.55,  32.53,"Africa/Khartoum"],
  // ── Angola ─────────────────────────────────────────────────────
  ["AO","Angola","Luanda",                  -8.84,  13.23,"Africa/Luanda"],
  // ── Congo ──────────────────────────────────────────────────────
  ["CD","DR Congo","Kinshasa",              -4.32,  15.32,"Africa/Kinshasa"],
  // ── Mozambique ─────────────────────────────────────────────────
  ["MZ","Mozambique","Maputo",             -25.97,  32.59,"Africa/Maputo"],
  // ── Zambia ─────────────────────────────────────────────────────
  ["ZM","Zambia","Lusaka",                 -15.42,  28.28,"Africa/Lusaka"],
  // ── Zimbabwe ───────────────────────────────────────────────────
  ["ZW","Zimbabwe","Harare",               -17.82,  31.05,"Africa/Harare"],
  // ── Cameroon ───────────────────────────────────────────────────
  ["CM","Cameroon","Yaoundé",                3.87,  11.52,"Africa/Douala"],
  ["CM","Cameroon","Douala",                 4.05,   9.70,"Africa/Douala"],
  // ── Senegal ────────────────────────────────────────────────────
  ["SN","Senegal","Dakar",                  14.71, -17.46,"Africa/Dakar"],
  // ── Côte d'Ivoire ──────────────────────────────────────────────
  ["CI","Côte d'Ivoire","Abidjan",           5.36,  -4.01,"Africa/Abidjan"],
  // ── Guatemala ──────────────────────────────────────────────────
  ["GT","Guatemala","Guatemala City",       14.64, -90.51,"America/Guatemala"],
  // ── Honduras ───────────────────────────────────────────────────
  ["HN","Honduras","Tegucigalpa",           14.10, -87.21,"America/Tegucigalpa"],
  // ── El Salvador ────────────────────────────────────────────────
  ["SV","El Salvador","San Salvador",       13.69, -89.19,"America/El_Salvador"],
  // ── Costa Rica ─────────────────────────────────────────────────
  ["CR","Costa Rica","San José",             9.93, -84.08,"America/Costa_Rica"],
  // ── Panama ─────────────────────────────────────────────────────
  ["PA","Panama","Panama City",              8.99, -79.52,"America/Panama"],
  // ── Dominican Republic ─────────────────────────────────────────
  ["DO","Dominican Republic","Santo Domingo",18.48, -69.90,"America/Santo_Domingo"],
  // ── Puerto Rico ────────────────────────────────────────────────
  ["PR","Puerto Rico","San Juan",           18.47, -66.11,"America/Puerto_Rico"],
  // ── Jordan ─────────────────────────────────────────────────────
  ["JO","Jordan","Amman",                   31.96,  35.95,"Asia/Amman"],
  // ── Lebanon ────────────────────────────────────────────────────
  ["LB","Lebanon","Beirut",                 33.89,  35.50,"Asia/Beirut"],
  // ── Qatar ──────────────────────────────────────────────────────
  ["QA","Qatar","Doha",                     25.29,  51.53,"Asia/Qatar"],
  // ── Kuwait ─────────────────────────────────────────────────────
  ["KW","Kuwait","Kuwait City",             29.37,  47.98,"Asia/Kuwait"],
  // ── Bahrain ────────────────────────────────────────────────────
  ["BH","Bahrain","Manama",                 26.23,  50.59,"Asia/Bahrain"],
  // ── Oman ───────────────────────────────────────────────────────
  ["OM","Oman","Muscat",                    23.61,  58.59,"Asia/Muscat"],
  // ── Yemen ──────────────────────────────────────────────────────
  ["YE","Yemen","Sanaa",                    15.35,  44.21,"Asia/Aden"],
  // ── Afghanistan ────────────────────────────────────────────────
  ["AF","Afghanistan","Kabul",              34.52,  69.18,"Asia/Kabul"],
  // ── Azerbaijan ─────────────────────────────────────────────────
  ["AZ","Azerbaijan","Baku",                40.41,  49.87,"Asia/Baku"],
  // ── Georgia ────────────────────────────────────────────────────
  ["GE","Georgia","Tbilisi",                41.69,  44.83,"Asia/Tbilisi"],
  // ── Armenia ────────────────────────────────────────────────────
  ["AM","Armenia","Yerevan",                40.18,  44.51,"Asia/Yerevan"],
  // ── Belarus ────────────────────────────────────────────────────
  ["BY","Belarus","Minsk",                  53.90,  27.57,"Europe/Minsk"],
  // ── Serbia ─────────────────────────────────────────────────────
  ["RS","Serbia","Belgrade",                44.81,  20.46,"Europe/Belgrade"],
  // ── Croatia ────────────────────────────────────────────────────
  ["HR","Croatia","Zagreb",                 45.81,  15.98,"Europe/Zagreb"],
  // ── Slovakia ───────────────────────────────────────────────────
  ["SK","Slovakia","Bratislava",            48.15,  17.11,"Europe/Bratislava"],
  // ── Bulgaria ───────────────────────────────────────────────────
  ["BG","Bulgaria","Sofia",                 42.70,  23.32,"Europe/Sofia"],
  // ── Ireland ────────────────────────────────────────────────────
  ["IE","Ireland","Dublin",                 53.33,  -6.25,"Europe/Dublin"],
  // ── Papua New Guinea ───────────────────────────────────────────
  ["PG","Papua New Guinea","Port Moresby",  -9.44, 147.18,"Pacific/Port_Moresby"],
  // ── Cambodia ───────────────────────────────────────────────────
  ["KH","Cambodia","Phnom Penh",            11.56, 104.92,"Asia/Phnom_Penh"],
  // ── Laos ───────────────────────────────────────────────────────
  ["LA","Laos","Vientiane",                 17.97, 102.60,"Asia/Vientiane"],
  // ── Mongolia ───────────────────────────────────────────────────
  ["MN","Mongolia","Ulaanbaatar",           47.91, 106.92,"Asia/Ulaanbaatar"],
  // ── North Korea ────────────────────────────────────────────────
  ["KP","North Korea","Pyongyang",          39.02, 125.75,"Asia/Pyongyang"],
  // ── Madagascar ─────────────────────────────────────────────────
  ["MG","Madagascar","Antananarivo",        -18.91,  47.54,"Indian/Antananarivo"],
];

function wmoToCondition(code: number): [WeatherCondition, string] {
  if (code === 0) return ["clear", "Clear sky"];
  if (code <= 2) return ["partly_cloudy", "Partly cloudy"];
  if (code === 3) return ["cloudy", "Overcast"];
  if (code <= 49) return ["fog", "Foggy"];
  if (code <= 59) return ["rain", "Drizzle"];
  if (code <= 69) return ["rain", "Rain"];
  if (code <= 79) return ["snow", "Snow"];
  if (code <= 82) return ["rain", "Rain showers"];
  if (code <= 84) return ["snow", "Snow showers"];
  if (code <= 99) return ["storm", "Thunderstorm"];
  return ["cloudy", "Unknown"];
}

export async function fetchWeatherBatch(): Promise<WeatherPayload[]> {
  const results: WeatherPayload[] = [];
  const BATCH = 16;

  for (let i = 0; i < LOCATIONS.length; i += BATCH) {
    const slice = LOCATIONS.slice(i, i + BATCH);
    const latList = slice.map(([,,,lat]) => lat).join(",");
    const lonList = slice.map(([,,,,lon]) => lon).join(",");
    const tzList  = slice.map(([,,,,,tz]) => tz).join(",");

    const url =
      `https://api.open-meteo.com/v1/forecast?` +
      `latitude=${latList}&longitude=${lonList}&timezone=${tzList}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,` +
      `weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,uv_index,visibility` +
      `&wind_speed_unit=kmh&forecast_days=1`;

    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) continue;
      const data = (await res.json()) as any;
      const items = Array.isArray(data) ? data : [data];

      items.forEach((item: any, idx: number) => {
        const [cc, countryName, cityName, lat, lon, tz] = slice[idx];
        const c = item.current;
        if (!c) return;
        const [condition, condition_desc] = wmoToCondition(c.weather_code ?? 0);
        const utcOffsetHours = (item.utc_offset_seconds ?? 0) / 3600;

        results.push({
          country_code: cc,
          country_name: countryName,
          region: cityName,
          lat,
          lon,
          temp_c:        Math.round((c.temperature_2m      ?? 0) * 10) / 10,
          feels_like_c:  Math.round((c.apparent_temperature ?? 0) * 10) / 10,
          humidity_pct:  c.relative_humidity_2m ?? 0,
          wind_kph:      Math.round((c.wind_speed_10m       ?? 0) * 10) / 10,
          wind_dir_deg:  c.wind_direction_10m   ?? 0,
          precip_mm:     c.precipitation        ?? 0,
          pressure_hpa:  Math.round(c.surface_pressure      ?? 1013),
          uv_index:      c.uv_index             ?? 0,
          visibility_km: Math.round((c.visibility            ?? 10000) / 1000),
          condition,
          condition_desc,
          timezone: tz,
          local_time: c.time ?? new Date().toISOString(),
          utc_offset_hours: utcOffsetHours,
        });
      });
    } catch (err) {
      console.error("[openMeteo] batch error:", (err as Error).message);
    }
  }

  return results;
}
