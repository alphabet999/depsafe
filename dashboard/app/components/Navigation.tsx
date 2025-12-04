"use client";

import Link from 'next/link';
import { useAuth } from '../context/AuthContext';
import { usePathname } from 'next/navigation';
import { Shield, User, LogOut, Menu, X, ChevronDown } from 'lucide-react';
import { useState } from 'react';

export default function Navigation() {
    const { user, logout } = useAuth();
    const pathname = usePathname();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);

    return (
        <nav className="bg-white dark:bg-slate-800 shadow-sm border-b border-slate-200 dark:border-slate-700">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">
                    <div className="flex">
                        <Link href="/" className="flex-shrink-0 flex items-center gap-2">
                            <Shield className="h-8 w-8 text-blue-600" />
                            <span className="font-bold text-xl text-slate-900 dark:text-white">DepSafe</span>
                        </Link>
                    </div>
                    {/* Desktop menu */}
                    <div className="hidden sm:ml-6 sm:flex sm:items-center gap-4">
                        {user ? (
                            <div className="relative">
                                <button onClick={() => setIsProfileOpen(!isProfileOpen)} className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600">
                                    <User className="h-5 w-5" />
                                    <span>{user.email}</span>
                                    <ChevronDown className="h-4 w-4" />
                                </button>
                                {isProfileOpen && (
                                    <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white dark:bg-slate-800 ring-1 ring-black ring-opacity-5 z-50">
                                        <div className="py-1">
                                            <button onClick={logout} className="flex w-full items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">
                                                <LogOut className="mr-2 h-4 w-4" /> Sign out
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <Link href="/login" className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-600">
                                Sign in
                            </Link>
                        )}
                    </div>
                    {/* Mobile menu button */}
                    <div className="flex items-center sm:hidden">
                        <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="inline-flex items-center justify-center p-2 rounded-md text-slate-400 hover:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                            {isMenuOpen ? <X className="block h-6 w-6" /> : <Menu className="block h-6 w-6" />}
                        </button>
                    </div>
                </div>
            </div>
            {/* Mobile menu */}
            {isMenuOpen && (
                <div className="sm:hidden">
                    <div className="pt-2 pb-3 space-y-1">
                        {user ? (
                            <div className="px-4 py-2">
                                <div className="text-base font-medium text-slate-800 dark:text-white">{user.email}</div>
                                <button onClick={logout} className="mt-3 flex items-center text-base font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white">
                                    <LogOut className="mr-2 h-5 w-5" /> Sign out
                                </button>
                            </div>
                        ) : (
                            <Link href="/login" className="block px-4 py-2 text-base font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white">
                                Sign in
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
}
