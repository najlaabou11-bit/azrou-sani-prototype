import { User } from "@/domain/models";

// Users matching Admin page
export const users: User[] = [
  {
    id: "USR001",
    name: "Ahmed Logistique",
    email: "logistics@azrousani.com",
    role: "Logistique",
    active: true,
  },
  {
    id: "USR002",
    name: "Fatima Inventaire",
    email: "inventory@azrousani.com",
    role: "Inventaire",
    active: true,
  },
  {
    id: "USR003",
    name: "Mohammed Facturation",
    email: "billing@azrousani.com",
    role: "Facturation",
    active: true,
  },
  {
    id: "USR004",
    name: "Aisha Caisse",
    email: "cashier@azrousani.com",
    role: "Caisse",
    active: true,
  },
  {
    id: "USR005",
    name: "Karim Direction",
    email: "ceo@azrousani.com",
    role: "Direction",
    active: true,
  },
  {
    id: "USR006",
    name: "Sara Admin",
    email: "admin@azrousani.com",
    role: "Admin",
    active: true,
  },
  {
    id: "USR007",
    name: "Hassan Ancien",
    email: "old.user@azrousani.com",
    role: "Logistique",
    active: false,
  },
];

