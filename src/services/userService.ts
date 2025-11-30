import { User } from "@/domain/models";
import { users } from "@/domain/users";
import { delay, generateId } from "./utils";

// In-memory users state
let currentUsers: User[] = [...users];

/**
 * Get all users
 */
export async function getUsers(): Promise<User[]> {
  await delay();
  return [...currentUsers];
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string): Promise<User | undefined> {
  await delay();
  return currentUsers.find((u) => u.id === userId);
}

/**
 * Get user by email
 */
export async function getUserByEmail(email: string): Promise<User | undefined> {
  await delay();
  return currentUsers.find((u) => u.email === email);
}

/**
 * Get active users only
 */
export async function getActiveUsers(): Promise<User[]> {
  await delay();
  return currentUsers.filter((u) => u.active);
}

/**
 * Get users by role
 */
export async function getUsersByRole(
  role: User["role"]
): Promise<User[]> {
  await delay();
  return currentUsers.filter((u) => u.role === role);
}

/**
 * Create a new user
 */
export async function createUser(user: Omit<User, "id">): Promise<User> {
  await delay();
  const existingUser = await getUserByEmail(user.email);
  if (existingUser) {
    throw new Error(`User with email ${user.email} already exists`);
  }
  const newUser: User = {
    ...user,
    id: generateId("USR"),
  };
  currentUsers.push(newUser);
  return newUser;
}

/**
 * Update a user
 */
export async function updateUser(userId: string, updates: Partial<User>): Promise<User> {
  await delay();
  const index = currentUsers.findIndex((u) => u.id === userId);
  if (index === -1) {
    throw new Error(`User ${userId} not found`);
  }
  currentUsers[index] = { ...currentUsers[index], ...updates };
  return currentUsers[index];
}

/**
 * Delete a user (soft delete by setting active to false)
 */
export async function deleteUser(userId: string): Promise<void> {
  await delay();
  await updateUser(userId, { active: false });
}

/**
 * Activate a user
 */
export async function activateUser(userId: string): Promise<User> {
  await delay();
  return updateUser(userId, { active: true });
}

/**
 * Deactivate a user
 */
export async function deactivateUser(userId: string): Promise<User> {
  await delay();
  return updateUser(userId, { active: false });
}

