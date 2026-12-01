export async function requireUser() {
  return { userId: 'demo-parent' }
}

export async function requireAdmin() {
  return requireUser()
}
