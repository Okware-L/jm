"use client";

import PageHero from "@/components/ds/PageHero";
import React from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";


const AgreementUpdate = () => {
  return (
    <div>
      <PageHero eyebrow="Invest · Trade" title={<>Euroasian Trade &amp; <em>Economic Cooperation</em></>} seed={101} lede="Agreement with the International Agency for the Euroasian Trade and Economic Cooperation." />
      <div className="container mx-auto px-4 py-12">

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="overflow-hidden rounded-lg bg-white shadow-lg">
            <CardHeader className="border-b border-rule bg-paper-2">
              <CardTitle className="text-xl text-brand">update</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                <p className="text-gray-700">
                  Our company has entered into an agreement with the
                  International Agency for the Euroasian Trade and Economic
                  Cooperation during the Caucus Investment Forum held in Grozny,
                  Russia on July 15-17, 2024.
                </p>

                <div className="rounded-lg bg-paper-2 p-4">
                  <h3 className="mb-2 text-lg font-semibold text-brand">
                    About the Agency
                  </h3>
                  <ul className="list-inside list-disc space-y-2 text-gray-700">
                    <li>Established in 2017 in Vladikavkaz, North Ossetia</li>
                    <li>
                      Conducts foreign trade activities in agriculture,
                      industry, and trade
                    </li>
                    <li>Works with over 100 Russian companies</li>
                    <li>
                      Supplies agricultural products to Iran and Caucasus
                      countries
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="mb-2 text-lg font-semibold text-brand">
                    Cooperation Benefits
                  </h3>
                  <ul className="list-inside list-disc space-y-2 text-gray-700">
                    <li>Partner search for Kenyan entrepreneurs</li>
                    <li>Transaction accompaniment</li>
                    <li>Legal assistance in contract signing</li>
                    <li>
                      Expanded presence of African businesses in southern Russia
                    </li>
                    <li>Distribution of Russian goods in Africa</li>
                  </ul>
                </div>

                <blockquote className="border-l-4 border-rule pl-4 italic text-gray-600">
                  &#34;This cooperation will give our members and non-members
                  access to the equipment they need for agriculture. We trust
                  that our cooperation will result in an improvement in the
                  agricultural sector and result in an increase in our
                  members&apos; capacity and overall economic growth fueled by
                  investment in the agriculture sector.&#34;
                </blockquote>

                <p className="text-gray-700">
                  This cooperation will also improve the terms of trade for
                  goods and agricultural products produced in Africa and other
                  members&apos; regions. We look forward to cooperating with
                  both companies and encourage our members to take advantage of
                  this new opportunity.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default AgreementUpdate;
