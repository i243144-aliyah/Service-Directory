"use client";
export default function AccountLogoutButton(){async function logout(){await fetch("/api/auth/logout",{method:"POST"});window.location.assign("/")}return <button type="button" onClick={logout}>Log out</button>}
