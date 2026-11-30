"use client";

import PageHero from "@/components/ds/PageHero";
import { readContent } from "@/lib/api-client";
import React from "react";
import { CardContent, CardFooter, Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import Image from "next/image";
//import Create from '../../components/createJob'
import { useEffect, useState } from "react";

const Page = () => {
  const [jobs, setJobs] = useState([]);

  const getJobs = async () => {
    try {
      setJobs(await readContent("jobs"));
    } catch (error) {
      console.error("Failed to load jobs", error);
    }
  };

  useEffect(() => {
    getJobs();
  }, []);
  return (
    <>
      <div className="min-h-screen bg-paper">

        <PageHero
          eyebrow="Careers"
          title={<>Roles &amp; <em>internships</em></>}
          seed={59}
          lede="Search for jobs and internships with JM-Qafri & NWCV. Discover the role that is right for you."
        >
          <Link href="/careers/tenders" className="inline-flex items-center gap-3 border-b border-brass-light pb-1 text-[12px] font-medium uppercase tracking-[0.14em] text-paper hover:text-brass-light">
            See available tenders
          </Link>
        </PageHero>
        <div className="container-x py-10">
          <label htmlFor="search" className="eyebrow mb-3 block text-slate-500">Search roles</label>
          <Input id="search" placeholder="Search for jobs" className="max-w-xl" />
        </div>
        <div className="w-full space-y-2 px-5 sm:space-y-6">
          {jobs.map((job) => (
            <div key={job.id} className="grid pb-10">
              <Card>
                <CardContent className="grid gap-4 p-5">
                  <div>
                    <Link href={`/careers/${job.id}`} key={job.id}>
                      <h3 className="text-2xl font-light">{job.title}</h3>
                    </Link>
                  </div>
                  <div className="grid hidden gap-2 md:block">
                    <div>
                      <h4 className="font-semibold">Location;</h4>
                      <p>{job.location}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold">Employment Type;</h4>
                      <p>{job.employment}</p>
                    </div>
                  </div>
                  <div className="hidden md:block">
                    <h4 className="font-semibold">Description</h4>
                    <p className="text-gray-500 dark:text-gray-400">
                      {job.description}
                    </p>
                  </div>
                </CardContent>

                <CardFooter className="hidden md:flex">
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
                          We&#39;re on a mission to make finance more
                          accessible.
                        </p>
                      </div>
                    </div>
                    <Link
                      className="mx-5 inline-flex h-9 items-center justify-center rounded-md bg-gray-100 px-4 py-2 text-sm font-medium"
                      href={`/careers/${job.id}`}
                      key={job.id}
                    >
                      Apply
                    </Link>
                  </div>
                </CardFooter>
              </Card>
            </div>
          ))}
        </div>

      </div>
    </>
  );
};

export default Page;
