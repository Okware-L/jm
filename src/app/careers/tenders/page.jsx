"use client";

import PageHero from "@/components/ds/PageHero";
import { readContent } from "@/lib/api-client";
import React from "react";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { CardFooter } from "@/components/ui/card";
import Image from "next/image";
import { useEffect, useState } from "react";

import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";

const TenderItem = ({ title, description, items, badge }) => (
  <div className="mb-8 ">
    <div className="bg-white p-4 rounded-lg shadow-md">
      <div className="flex justify-between">
        <h2 className="text-xl font-bold mb-4">{title}</h2>
        <Badge>{badge}</Badge>
      </div>

      <p className=" text-gray-600 mb-4 p-5">{description}</p>
      <div className="sm:grid sm:grid-cols-4 gap-2 shadow-inner p-5 bg-gray-100 hidden">
        {items.map((item, index) => (
          <div key={index}>
            <p className="font-light text-sm">.{item}</p>
          </div>
        ))}
      </div>

      <CardFooter className="hidden md:flex my-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Image
              alt="Company logo"
              className="rounded-full"
              height="40"
              src="/jmlogoblack.svg"
              style={{
                aspectRatio: "40/40",
                objectFit: "cover",
              }}
              width="40"
            />
            <div className="text-sm font-medium">
              <h4>JM-Qafri Methuselah</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Support system for you and your business.
              </p>
            </div>
          </div>
        </div>
      </CardFooter>

      <div className="flex flex-col">
        <Drawer>
          <DrawerTrigger className="md:hidden text-start">
            See list
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>{title}</DrawerTitle>
              <DrawerDescription>{description}</DrawerDescription>
            </DrawerHeader>
            <div className="grid gap-2 shadow-inner p-5">
              {items.map((item, index) => (
                <div key={index}>
                  <p className="font-light text-sm">.{item}</p>
                </div>
              ))}
            </div>
            <DrawerFooter>
              <DrawerClose>
                <button className="btn btn-wide">Close</button>
              </DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>

        <Link href="/careers/tenders/apply">
          <button className="btn btn-wide my-2 hover:animate-bounce duration-700 text-white">
            Apply
          </button>
        </Link>
      </div>
    </div>
  </div>
);

const TendersPage = () => {
  const [tenders, setTenders] = useState([]);

  const getTenders = async () => {
    try {
      setTenders(await readContent("tenders"));
    } catch (error) {
      console.error("Failed to load tenders", error);
    }
  };

  useEffect(() => {
    getTenders();
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <PageHero
        eyebrow="Careers · Tenders"
        title={<>JM-Qafri Methuselah <em>tenders</em></>}
        seed={61}
        lede="Explore opportunities for procurement and partnerships. Below are the categories of tenders currently available."
      />
      <div className="min-h-screen bg-paper px-5 py-10 text-ink">
        <div className="container-x pb-8">
          <label htmlFor="search" className="eyebrow mb-3 block text-slate-500">Search tenders</label>
          <Input id="search" placeholder="Search for tenders" className="max-w-xl" />
        </div>

        {tenders.map((tender) => (
          <TenderItem
            key={tender.id}
            title={tender.title}
            description={tender.description}
            items={tender.Items}
            badge={tender.badge}
          />
        ))}
      </div>
    </div>
  );
};

export default TendersPage;
