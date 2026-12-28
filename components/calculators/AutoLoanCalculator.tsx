'use client';

import { useState } from 'react';
import { useLocale as useSiteLocale } from 'next-intl';

function installment(principal: number, annualRate: number, months: number) {
  const rate = annualRate / 1200;
  if (rate === 0) return { monthlyPayment: principal / months, totalInterest: 0 };
  const monthlyPayment = principal * rate / -Math.expm1(-months * Math.log1p(rate));
  return { monthlyPayment, totalInterest: Math.max(0, monthlyPayment * months - principal) };
}

function quote(vehiclePrice: number, downPayment: number, tradeInValue: number,
  salesTax: number, loanTerm: number, interestRate: number) {
  // Tax is based on the full vehicle price. Cash and trade-in reduce financing.
  const tax = Math.round(vehiclePrice * salesTax) / 100;
  const amountToFinance = Math.round((vehiclePrice + tax - downPayment - tradeInValue) * 100) / 100;
  if (amountToFinance < 0 || !Number.isFinite(amountToFinance)) return null;
  const payment = installment(amountToFinance, interestRate, loanTerm);
  const rates = [...new Set([4, 5, 6, 7, 8, interestRate])].sort((a, b) => a - b);
  return {
    vehiclePrice, downPayment, tradeInValue, loanTerm, interestRate,
    salesTax: tax, amountToFinance, ...payment,
    totalCost: vehiclePrice + tax + payment.totalInterest,
    comparison: rates.map(rate => ({ rate, ...installment(amountToFinance, rate, loanTerm) })),
  };
}

type Quote = NonNullable<ReturnType<typeof quote>>;

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const money = (value: number) => currency.format(value);

interface AutoLoanCalculatorProps {
  onCalculate?: (result: Quote) => void;
}

export default function AutoLoanCalculator({ onCalculate }: AutoLoanCalculatorProps) {
  const locale: 'en' | 'zh' = useSiteLocale() === 'zh' ? 'zh' : 'en';

  const [vehiclePrice, setVehiclePrice] = useState(35000);
  const [downPayment, setDownPayment] = useState(5000);
  const [tradeInValue, setTradeInValue] = useState(5000);
  const [loanTerm, setLoanTerm] = useState(60);
  const [interestRate, setInterestRate] = useState(6.5);
  const [salesTax, setSalesTax] = useState(7.5);

  const [result, setResult] = useState<Quote | null>(null);
  const [invalidBalance, setInvalidBalance] = useState(false);

  function calculateAutoLoan() {
    const next = quote(vehiclePrice, downPayment, tradeInValue, salesTax, loanTerm, interestRate);
    setInvalidBalance(!next);
    setResult(next);
    if (next) onCalculate?.(next);
  }

  return (
    <div className="max-w-4xl mx-auto">
      <form
        className="bg-white rounded-2xl shadow-card p-8"
        onChange={() => { setResult(null); setInvalidBalance(false); }}
        onSubmit={(event) => { event.preventDefault(); calculateAutoLoan(); }}
      >
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          {locale === 'zh' ? '输入购车信息' : 'Enter Vehicle Information'}
        </h2>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {locale === 'zh' ? '车价' : 'Vehicle Price'}
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">
                $
              </span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={vehiclePrice}
                onChange={(e) => setVehiclePrice(Number(e.target.value))}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {locale === 'zh' ? '首付现金' : 'Down Payment'}
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">
                $
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={downPayment}
                onChange={(e) => setDownPayment(Number(e.target.value))}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {locale === 'zh' ? '旧车置换价' : 'Trade-in Value'}
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">
                $
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={tradeInValue}
                onChange={(e) => setTradeInValue(Number(e.target.value))}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
            <p className="text-xs text-gray-500">
              {locale === 'zh' ? '置换可减少需贷款金额' : 'Reduces amount to be financed'}
            </p>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {locale === 'zh' ? '销售税率' : 'Sales Tax Rate'}
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={salesTax}
                onChange={(e) => setSalesTax(Number(e.target.value))}
                className="w-full pr-8 px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">%</span>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {locale === 'zh' ? '贷款期限' : 'Loan Term'}
            </label>
            <select
              value={loanTerm}
              onChange={(e) => setLoanTerm(Number(e.target.value))}
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="24">24 {locale === 'zh' ? '个月（2年）' : 'months (2 years)'}</option>
              <option value="36">36 {locale === 'zh' ? '个月（3年）' : 'months (3 years)'}</option>
              <option value="48">48 {locale === 'zh' ? '个月（4年）' : 'months (4 years)'}</option>
              <option value="60">60 {locale === 'zh' ? '个月（5年）' : 'months (5 years)'}</option>
              <option value="72">72 {locale === 'zh' ? '个月（6年）' : 'months (6 years)'}</option>
              <option value="84">84 {locale === 'zh' ? '个月（7年）' : 'months (7 years)'}</option>
            </select>
            <p className="text-xs text-gray-500">
              {locale === 'zh' ? '短期月供高但总利息少' : 'Shorter term = higher payment but less interest'}
            </p>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {locale === 'zh' ? '年利率' : 'Annual Interest Rate'}
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="w-full pr-8 px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">%</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-center">
          <button
            type="submit"
            className="px-8 py-4 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-lg font-semibold hover:from-primary-700 hover:to-primary-800 transition-all duration-300 shadow-lg hover:shadow-xl"
          >
            {locale === 'zh' ? '计算车贷' : 'Calculate Auto Loan'}
          </button>
        </div>
        {invalidBalance && (
          <p role="alert" className="mt-4 text-red-700">
            {locale === 'zh' ? '首付与置换金额合计不能超过含税车价。' : 'Down payment and trade-in cannot exceed the price including tax.'}
          </p>
        )}
        <p className="mt-4 text-sm text-gray-600">
          {locale === 'zh'
            ? '按全额车价计算销售税，再扣除首付和置换金额。按月等额还款，不含其他费用。总成本含首付、置换、税及利息。'
            : 'Sales tax applies to the full price before down payment and trade-in. Equal monthly payments exclude other fees. Total cost includes cash down, trade-in, tax and interest.'}
        </p>
      </form>

      {result && (
        <div className="mt-8 space-y-6">
          <div className="rounded-xl p-6 shadow-card bg-white">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{locale === 'zh' ? '月供估算' : 'Monthly Payment Estimate'}</h3>
            <div className="text-center">
              <p className="text-5xl font-bold text-primary-600 mb-2">
                {money(result.monthlyPayment)}
              </p>
              <p className="text-gray-600">
                {locale === 'zh' ? '每月' : 'per month'} · {result.loanTerm} {locale === 'zh' ? '个月' : 'months'}
              </p>
            </div>
          </div>

          <div className="rounded-xl p-6 shadow-card bg-white">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{locale === 'zh' ? '贷款摘要' : 'Loan Summary'}</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-600">{locale === 'zh' ? '车价' : 'Vehicle Price'}</span>
                  <span className="font-medium">{money(result.vehiclePrice)}</span>
                </div>
                <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-600">{locale === 'zh' ? '销售税' : 'Sales Tax'}</span>
                  <span className="font-medium">{money(result.salesTax)}</span>
                </div>
                <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-600">{locale === 'zh' ? '首付' : 'Down Payment'}</span>
                  <span className="font-medium text-green-600">-{money(result.downPayment)}</span>
                </div>
                <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-600">{locale === 'zh' ? '置换折价' : 'Trade-in'}</span>
                  <span className="font-medium text-green-600">-{money(result.tradeInValue)}</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between p-3 bg-blue-50 rounded-lg">
                  <span className="text-blue-800 font-medium">{locale === 'zh' ? '贷款金额' : 'Loan Amount'}</span>
                  <span className="font-bold text-blue-600">{money(result.amountToFinance)}</span>
                </div>
                <div className="flex justify-between p-3 bg-amber-50 rounded-lg">
                  <span className="text-amber-800 font-medium">{locale === 'zh' ? '总利息' : 'Total Interest'}</span>
                  <span className="font-bold text-amber-600">+{money(result.totalInterest)}</span>
                </div>
                <div className="flex justify-between p-3 bg-red-50 rounded-lg border border-red-100">
                  <span className="text-red-800 font-semibold">{locale === 'zh' ? '总成本' : 'Total Cost'}</span>
                  <span className="font-bold text-red-600">{money(result.totalCost)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl p-6 shadow-card bg-white">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{locale === 'zh' ? '利率对比' : 'Interest Rate Comparison'}</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">{locale === 'zh' ? '利率' : 'Rate'}</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">{locale === 'zh' ? '月供' : 'Monthly'}</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">{locale === 'zh' ? '总利息' : 'Total Interest'}</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">{locale === 'zh' ? '节省' : 'Savings'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {result.comparison.map(row => {
                    const savings = result.totalInterest - row.totalInterest;
                    return (
                      <tr key={row.rate} className={row.rate === result.interestRate ? 'bg-primary-50' : ''}>
                        <td className="px-4 py-3 font-medium">{row.rate}%</td>
                        <td className="px-4 py-3">{money(row.monthlyPayment)}</td>
                        <td className="px-4 py-3 text-gray-500">{money(row.totalInterest)}</td>
                        <td className="px-4 py-3 text-green-600">
                          {savings >= 0.005 ? money(savings) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl p-6 shadow-card bg-white">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{locale === 'zh' ? '购车贷款小贴士' : 'Auto Loan Tips'}</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-4 bg-amber-50 rounded-lg border border-amber-100">
                <p className="font-semibold text-amber-800 mb-1">{locale === 'zh' ? '首付比例' : 'Down Payment'}</p>
                <p className="text-sm text-amber-700">
                  {locale === 'zh' ? '建议首付至少20%，可获得更好利率并避免负资产。' : '20% down typically gets better rates and avoids being underwater.'}
                </p>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                <p className="font-semibold text-blue-800 mb-1">{locale === 'zh' ? '贷款期限' : 'Loan Term'}</p>
                <p className="text-sm text-blue-700">
                  {locale === 'zh' ? '尽量选择60个月以下，长期贷款利息高且风险大。' : 'Keep term under 60 months to minimize total interest paid.'}
                </p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg border border-green-100">
                <p className="font-semibold text-green-800 mb-1">{locale === 'zh' ? '信用分数' : 'Credit Score'}</p>
                <p className="text-sm text-green-700">
                  {locale === 'zh' ? '信用分720以上可获得最佳利率（~5%）。' : '720+ credit score typically gets best rates (~5%).'}
                </p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg border border-purple-100">
                <p className="font-semibold text-purple-800 mb-1">{locale === 'zh' ? '多方比较' : 'Shop Around'}</p>
                <p className="text-sm text-purple-700">
                  {locale === 'zh' ? '比较银行、信用合作社和经销商贷款利率。' : 'Compare rates from banks, credit unions, and dealers.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
