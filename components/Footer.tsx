"use client";

import { User } from "@prisma/client";
import { useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { FaBandcamp, FaInstagram } from "react-icons/fa";
import Login from "./Login";

const Footer: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const { data: session, status } = useSession();
  const [scrollDirection, setScrollDirection] = useState<"up" | "down" | null>(
    null
  );

  const fetchUser = useCallback(async () => {
    if (status === "authenticated" && session?.user?.email) {
      const data = await fetch(
        `/api/user?email=${session?.user?.email as string}`
      ).then((res) => res.json());
      setUser(data);
    }
  }, [status, session?.user?.email]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY > lastScrollY) {
        setScrollDirection("down");
      } else if (currentScrollY < lastScrollY) {
        setScrollDirection("up");
      }

      lastScrollY = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <footer
      className={`fixed bottom-0 left-0 w-full bg-perso-bg bg-opacity-60 text-perso-white-two border-t-2 border-t-perso-yellow-one transition-transform duration-300 group ${
        scrollDirection === "down" ? "translate-y-full" : "translate-y-0"
      }`}
      aria-label="Footer"
    >
      {/* Conteneur principal du footer */}
      <div className="flex flex-col justify-center items-center h-12 md:h-16 group-hover:h-auto overflow-hidden transition-all duration-300">
        {/* Section supérieure : Logo + Icônes sociales */}
        <div className="flex items-center justify-center space-x-6 py-1">
          <Link href="/" className="rounded-md overflow-hidden block">
            <Image
              src="/assets/images/spinosor_logo_light.jpeg"
              alt="Spinosor Records logo"
              width={105}
              height={105}
            />
          </Link>
          
          {[
            {
              href: "https://instagram.com",
              icon: FaInstagram,
              label: "Instagram",
            },
            {
              href: "https://bandcamp.com",
              icon: FaBandcamp,
              label: "Bandcamp",
            },
          ].map(({ href, icon: Icon, label }) => (
            <Link
              key={href}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="icon-link hover:text-perso-yellow-one transition duration-200"
              aria-label={label}
            >
              <Icon size={24} />
            </Link>
          ))}
        </div>

        {/* Section inférieure : Mentions légales + Connection + Admin */}
        <div className="hidden group-hover:flex items-center justify-center gap-4 py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <Link href="/home/legal">
            <button className="btn-secondary py-2 px-6 border rounded-md border-perso-yellow-one text-perso-yellow-one hover:bg-perso-yellow-two hover:text-perso-white-one text-sm transition duration-200">
              Mentions légales
            </button>
          </Link>
          
          {user?.role === "ADMIN" && (
            <Link href="/admin">
              <button className="py-2 px-6 border rounded-md border-perso-yellow-one text-perso-yellow-one hover:bg-perso-yellow-two hover:text-perso-white-one text-sm transition duration-200">
                Admin
              </button>
            </Link>
          )}
          
          <div className="py-2 px-6">
            <Login />
          </div>
        </div>

        {/* Copyright */}
        <div className="hidden group-hover:flex justify-center py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <p className="text-xs text-center text-perso-white-two">
            &copy; {new Date().getFullYear()} Spinosor Records. Tous droits
            réservés.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
