'use server'
import { redirect } from 'next/navigation'

export async function signup() {
  redirect('/parent/dashboard')
}

export async function login() {
  redirect('/parent/dashboard')
}

export async function requestReset() {
  redirect('/parent/dashboard')
}

export async function updatePassword() {
  redirect('/parent/dashboard')
}

export async function logout() {
  redirect('/')
}
