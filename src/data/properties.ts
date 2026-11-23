import type { MealOptions } from '@/lib/mealPricing';
import propertyResort from '@/assets/property-resort.jpg';
import propertyHotel from '@/assets/property-hotel.jpg';
import propertyLodge from '@/assets/property-lodge.jpg';
import propertyVilla2 from '@/assets/property-villa-2.jpg';
import propertyHeritage from '@/assets/property-heritage.jpg';
import propertyApartment from '@/assets/property-apartment.jpg';
import heroVilla from '@/assets/hero-villa.jpg';
import roomDeluxe from '@/assets/room-deluxe.jpg';
import roomSuite from '@/assets/room-suite.jpg';
import roomFamily from '@/assets/room-family.jpg';

export interface Room {
  id: string;
  name: string;
  description: string;
  image: string;
  price: number;
  maxGuests: number;
  extraBedPrice?: number;
  mealOptions?: MealOptions;
  totalRooms?: number;
  beds: number;
  baths: number;
  size: number;
  amenities: string[];
}

export interface Property {
  id: string;
  slug: string;
  name: string;
  type: 'hotel' | 'villa' | 'resort' | 'apartment' | 'lodge' | 'heritage';
  description: string;
  shortDescription: string;
  location: string;
  city: string;
  state: string;
  image: string;
  images: string[];
  rating: number;
  reviewCount: number;
  priceFrom: number;
  amenities: string[];
  highlights: string[];
  rooms: Room[];
  featured: boolean;
  verified: boolean;
}

export const properties: Property[] = [
  {
    id: '1',
    slug: 'bapus-villa-goa',
    name: "BapusVilla",
    type: 'villa',
    description: 'Experience luxury living at BapusVilla, a stunning beachfront property in Goa. This exclusive villa offers breathtaking ocean views, private pool, and personalized butler service. Perfect for families and groups seeking an unforgettable vacation.',
    shortDescription: 'Luxury beachfront villa with private pool and ocean views',
    location: 'Candolim Beach, North Goa',
    city: 'Goa',
    state: 'Goa',
    image: heroVilla,
    images: [heroVilla, roomDeluxe, roomSuite, roomFamily],
    rating: 4.9,
    reviewCount: 248,
    priceFrom: 8500,
    amenities: ['Private Pool', 'Beach Access', 'Free WiFi', 'Butler Service', 'Airport Transfer', 'Breakfast Included', 'Air Conditioning', 'Kitchen'],
    highlights: ['Beachfront Location', 'Sunset Views', 'Private Chef Available'],
    rooms: [
      { id: '1-1', name: 'Deluxe Room', description: 'Elegant room with garden views', image: roomDeluxe, price: 8500, maxGuests: 2, beds: 1, baths: 1, size: 450, amenities: ['Free WiFi', 'Breakfast', 'AC'] },
      { id: '1-2', name: 'Pool Suite', description: 'Suite with private plunge pool', image: roomSuite, price: 15000, maxGuests: 4, beds: 2, baths: 2, size: 800, amenities: ['Private Pool', 'Ocean View', 'Butler'] },
      { id: '1-3', name: 'Family Villa', description: 'Perfect for families', image: roomFamily, price: 25000, maxGuests: 8, beds: 4, baths: 3, size: 1500, amenities: ['Private Pool', 'Kitchen', 'Garden'] },
    ],
    featured: true,
    verified: true,
  },
  {
    id: '2',
    slug: 'palm-beach-resort',
    name: 'Palm Beach Resort & Spa',
    type: 'resort',
    description: 'A world-class beachfront resort offering luxury accommodations, multiple restaurants, spa services, and water sports. Perfect for both romantic getaways and family vacations.',
    shortDescription: 'Premium beachfront resort with spa and multiple dining options',
    location: 'Calangute Beach, North Goa',
    city: 'Goa',
    state: 'Goa',
    image: propertyResort,
    images: [propertyResort, roomSuite, roomDeluxe],
    rating: 4.7,
    reviewCount: 1256,
    priceFrom: 12000,
    amenities: ['Spa', 'Multiple Pools', 'Beachfront', 'Restaurants', 'Gym', 'Kids Club', 'Water Sports', 'Bar'],
    highlights: ['Award-Winning Spa', '5 Restaurants', 'Private Beach'],
    rooms: [
      { id: '2-1', name: 'Superior Room', description: 'Comfortable room with resort views', image: roomDeluxe, price: 12000, maxGuests: 2, beds: 1, baths: 1, size: 400, amenities: ['Pool Access', 'Breakfast', 'AC'] },
      { id: '2-2', name: 'Ocean Suite', description: 'Luxurious suite with ocean views', image: roomSuite, price: 22000, maxGuests: 3, beds: 1, baths: 2, size: 700, amenities: ['Ocean View', 'Lounge', 'Butler'] },
    ],
    featured: true,
    verified: true,
  },
  {
    id: '3',
    slug: 'the-tea-hotel-mumbai',
    name: 'The Tea Hotel',
    type: 'hotel',
    description: 'A boutique hotel in the heart of Mumbai offering modern luxury with personalized service. Walking distance to major attractions, shopping, and dining.',
    shortDescription: 'Modern boutique hotel in downtown Mumbai',
    location: 'Colaba, South Mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    image: propertyHotel,
    images: [propertyHotel, roomDeluxe, roomSuite],
    rating: 4.5,
    reviewCount: 832,
    priceFrom: 9500,
    amenities: ['Rooftop Bar', 'Restaurant', 'Free WiFi', 'Gym', 'Concierge', 'Valet Parking', 'Business Center'],
    highlights: ['Central Location', 'Award-Winning Restaurant', 'City Views'],
    rooms: [
      { id: '3-1', name: 'Classic Room', description: 'Stylish room with city views', image: roomDeluxe, price: 9500, maxGuests: 2, beds: 1, baths: 1, size: 350, amenities: ['City View', 'WiFi', 'Minibar'] },
      { id: '3-2', name: 'Executive Suite', description: 'Spacious suite with living area', image: roomSuite, price: 18000, maxGuests: 2, beds: 1, baths: 1, size: 550, amenities: ['Living Room', 'Work Desk', 'Butler'] },
    ],
    featured: false,
    verified: true,
  },
  {
    id: '4',
    slug: 'himalayan-lodge-manali',
    name: 'Himalayan Mountain Lodge',
    type: 'lodge',
    description: 'Escape to the mountains at this stunning wooden lodge in Manali. Surrounded by pine forests with breathtaking Himalayan views, perfect for nature lovers and adventure seekers.',
    shortDescription: 'Cozy mountain lodge with stunning Himalayan views',
    location: 'Old Manali',
    city: 'Manali',
    state: 'Himachal Pradesh',
    image: propertyLodge,
    images: [propertyLodge, roomFamily, roomDeluxe],
    rating: 4.8,
    reviewCount: 423,
    priceFrom: 6500,
    amenities: ['Mountain Views', 'Fireplace', 'Free WiFi', 'Restaurant', 'Trekking Guides', 'Bonfire', 'Library'],
    highlights: ['Snow-Capped Views', 'Adventure Activities', 'Local Cuisine'],
    rooms: [
      { id: '4-1', name: 'Valley View Room', description: 'Cozy room with valley views', image: roomDeluxe, price: 6500, maxGuests: 2, beds: 1, baths: 1, size: 320, amenities: ['Mountain View', 'Heater', 'Balcony'] },
      { id: '4-2', name: 'Family Cottage', description: 'Spacious cottage for families', image: roomFamily, price: 14000, maxGuests: 6, beds: 3, baths: 2, size: 900, amenities: ['Private Garden', 'Fireplace', 'Kitchen'] },
    ],
    featured: true,
    verified: true,
  },
  {
    id: '5',
    slug: 'sunset-villa-kerala',
    name: 'Sunset Bay Villa',
    type: 'villa',
    description: 'A luxurious private villa overlooking the Arabian Sea in Kerala. Features infinity pool, Ayurvedic spa, and authentic Kerala cuisine. The perfect wellness retreat.',
    shortDescription: 'Private villa with infinity pool overlooking the sea',
    location: 'Varkala Beach',
    city: 'Varkala',
    state: 'Kerala',
    image: propertyVilla2,
    images: [propertyVilla2, roomSuite, roomDeluxe],
    rating: 4.9,
    reviewCount: 167,
    priceFrom: 18000,
    amenities: ['Infinity Pool', 'Ayurvedic Spa', 'Private Beach', 'Chef', 'Yoga Classes', 'Airport Transfer'],
    highlights: ['Cliffside Location', 'Wellness Focus', 'Sunset Views'],
    rooms: [
      { id: '5-1', name: 'Ocean Suite', description: 'Suite with panoramic ocean views', image: roomSuite, price: 18000, maxGuests: 2, beds: 1, baths: 1, size: 600, amenities: ['Ocean View', 'Private Balcony', 'Spa Bath'] },
    ],
    featured: true,
    verified: true,
  },
  {
    id: '6',
    slug: 'royal-heritage-palace-jaipur',
    name: 'Royal Heritage Palace',
    type: 'heritage',
    description: 'Stay like royalty in this restored 19th-century palace hotel. Features original architecture, antique furnishings, and royal hospitality in the heart of the Pink City.',
    shortDescription: 'Historic palace hotel with royal heritage and modern luxury',
    location: 'Civil Lines, Jaipur',
    city: 'Jaipur',
    state: 'Rajasthan',
    image: propertyHeritage,
    images: [propertyHeritage, roomSuite, roomFamily],
    rating: 4.8,
    reviewCount: 589,
    priceFrom: 22000,
    amenities: ['Heritage Architecture', 'Pool', 'Spa', 'Fine Dining', 'Cultural Shows', 'Palace Tour', 'Vintage Car Rides'],
    highlights: ['Royal Experience', 'Historic Palace', 'Award-Winning Restaurant'],
    rooms: [
      { id: '6-1', name: 'Heritage Suite', description: 'Royal suite with antique décor', image: roomSuite, price: 22000, maxGuests: 2, beds: 1, baths: 1, size: 700, amenities: ['Palace View', 'Antique Furniture', 'Butler'] },
      { id: '6-2', name: 'Maharaja Suite', description: 'The grandest accommodation', image: roomFamily, price: 45000, maxGuests: 4, beds: 2, baths: 2, size: 1200, amenities: ['Private Terrace', 'Living Room', 'Royal Dining'] },
    ],
    featured: false,
    verified: true,
  },
  {
    id: '7',
    slug: 'urban-suites-bangalore',
    name: 'Urban Suites Bangalore',
    type: 'apartment',
    description: 'Modern serviced apartments in the heart of Bangalore\'s tech hub. Perfect for business travelers and long stays with full kitchen and workspace.',
    shortDescription: 'Modern serviced apartments in tech hub location',
    location: 'Indiranagar',
    city: 'Bangalore',
    state: 'Karnataka',
    image: propertyApartment,
    images: [propertyApartment, roomDeluxe, roomSuite],
    rating: 4.4,
    reviewCount: 312,
    priceFrom: 5500,
    amenities: ['Full Kitchen', 'Workspace', 'Gym', 'High-Speed WiFi', 'Laundry', 'Parking', 'Security'],
    highlights: ['Long Stay Discounts', 'Self Check-in', 'Workspace'],
    rooms: [
      { id: '7-1', name: 'Studio Apartment', description: 'Compact studio with all essentials', image: roomDeluxe, price: 5500, maxGuests: 2, beds: 1, baths: 1, size: 400, amenities: ['Kitchenette', 'WiFi', 'TV'] },
      { id: '7-2', name: '1BHK Apartment', description: 'Separate bedroom and living area', image: roomSuite, price: 8500, maxGuests: 3, beds: 1, baths: 1, size: 650, amenities: ['Full Kitchen', 'Washer', 'Balcony'] },
    ],
    featured: false,
    verified: true,
  },
];

export const propertyTypes = [
  { value: 'all', label: 'All Properties', icon: '🏠' },
  { value: 'hotel', label: 'Hotels', icon: '🏨' },
  { value: 'villa', label: 'Villas', icon: '🏡' },
  { value: 'resort', label: 'Resorts', icon: '🏖️' },
  { value: 'apartment', label: 'Apartments', icon: '🏢' },
  { value: 'lodge', label: 'Lodges', icon: '🏔️' },
  { value: 'heritage', label: 'Heritage', icon: '🏛️' },
];

export const popularDestinations = [
  { name: 'Goa', image: heroVilla, propertyCount: 245 },
  { name: 'Mumbai', image: propertyHotel, propertyCount: 189 },
  { name: 'Jaipur', image: propertyHeritage, propertyCount: 156 },
  { name: 'Manali', image: propertyLodge, propertyCount: 98 },
  { name: 'Kerala', image: propertyVilla2, propertyCount: 134 },
  { name: 'Bangalore', image: propertyApartment, propertyCount: 201 },
];

export const getPropertyBySlug = (slug: string): Property | undefined => {
  return properties.find((p) => p.slug === slug);
};

export const getFeaturedProperties = (): Property[] => {
  return properties.filter((p) => p.featured);
};

export const searchProperties = (
  query: string,
  type?: string,
  minPrice?: number,
  maxPrice?: number,
  city?: string
): Property[] => {
  return properties.filter((property) => {
    const matchesQuery =
      !query ||
      property.name.toLowerCase().includes(query.toLowerCase()) ||
      property.city.toLowerCase().includes(query.toLowerCase()) ||
      property.location.toLowerCase().includes(query.toLowerCase());
    
    const matchesType = !type || type === 'all' || property.type === type;
    const matchesMinPrice = !minPrice || property.priceFrom >= minPrice;
    const matchesMaxPrice = !maxPrice || property.priceFrom <= maxPrice;
    const matchesCity = !city || property.city.toLowerCase() === city.toLowerCase();

    return matchesQuery && matchesType && matchesMinPrice && matchesMaxPrice && matchesCity;
  });
};
