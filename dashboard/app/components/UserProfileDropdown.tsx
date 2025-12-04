"use client";

import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Link from 'next/link';
import { User, LogOut, Moon, Sun, Settings, HelpCircle, Globe, FileText, Briefcase } from 'lucide-react';

export default function UserProfileDropdown() {
    const { user, logout } = useAuth();
    const { darkMode, toggleTheme } = useTheme();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    if (!user) return null;

    // Get initials from full name or username
    const getInitials = () => {
        if (user.full_name) {
            const names = user.full_name.split(' ');
            if (names.length >= 2) {
                return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
            }
            return names[0][0].toUpperCase();
        }
        return user.username.slice(0, 2).toUpperCase();
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="inline-block text-center no-underline focus:outline-none group"
            >
                <div className="h-12 w-12 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 border-2 border-white/30 flex items-center justify-center text-white font-bold text-lg overflow-hidden shadow-sm group-hover:border-white/50 transition-all">
                    {getInitials()}
                </div>
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                    {/* Header Section */}
                    <div className="p-4 border-b border-slate-100 dark:border-slate-700">
                        <div className="flex items-start gap-3 mb-3">

                            <div className="flex-1 min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white truncate text-base">
                                    Welcome, {user.full_name || user.username}
                                </p>

                            </div>
                        </div>
                        <Link
                            href="/profile"
                            className="block w-full text-center py-1.5 rounded-full border border-blue-600 text-blue-600 dark:text-blue-400 text-sm font-bold hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                            onClick={() => setIsOpen(false)}
                        >
                            View profile
                        </Link>
                    </div>


                    {/* Sign Out */}
                    <div className="py-2">
                        <button
                            onClick={() => {
                                setIsOpen(false);
                                logout();
                            }}
                            className="w-full flex items-center gap-2 px-4 py-1 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors hover:underline decoration-slate-400"
                        >
                            <LogOut size={16} />
                            <span>Sign Out</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
