import { useEffect, useState } from "react";
import "./App.css";
import { supabase } from "./supabaseClient";

import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
} from "chart.js";

import { Pie, Line } from "react-chartjs-2";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement
);

type Expense = {
  id: number;
  title: string;
  amount: number;
  category: string;
  created_at: string;
};

function App() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [searchTerm, setSearchTerm] = useState("");

  const fetchExpenses = async () => {
    const { data, error } = await supabase.from("expenses").select("*");

    if (error) {
      console.log("Error fetching data:", error);
    } else {
      setExpenses(data || []);
    }
  };

  useEffect(() => {
  fetchExpenses();

  const channel = supabase
    .channel("expenses-changes")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "expenses" },
      () => {
        fetchExpenses();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, []);

  const addExpense = async () => {
    if (!title || !amount) return;

    const { error } = await supabase.from("expenses").insert([
      {
        title,
        amount: Number(amount),
        category,
      },
    ]);

    if (error) {
      console.log("Error adding expense:", error);
    } else {
      setTitle("");
      setAmount("");
      setCategory("Food");
      fetchExpenses();
    }
  };

  const deleteExpense = async (id: number) => {
    const { error } = await supabase.from("expenses").delete().eq("id", id);

    if (error) {
      console.log("Error deleting expense:", error);
    } else {
      fetchExpenses();
    }
  };

  const totalExpenses = expenses.reduce(
    (sum, exp) => sum + Number(exp.amount),
    0
  );

  const categoryTotals = expenses.reduce((totals, exp) => {
    const categoryName = exp.category || "Other";
    totals[categoryName] =
      (totals[categoryName] || 0) + Number(exp.amount);
    return totals;
  }, {} as Record<string, number>);

  const pieChartData = {
    labels: Object.keys(categoryTotals),
    datasets: [
      {
        label: "Spending by Category",
        data: Object.values(categoryTotals),
        backgroundColor: [
          "#ff6384",
          "#36a2eb",
          "#ffce56",
          "#4bc0c0",
          "#9966ff",
        ],
      },
    ],
  };

  const monthlyTotals = expenses.reduce((totals, exp) => {
    const date = new Date(exp.created_at);

    const monthYear = date.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });

    totals[monthYear] =
      (totals[monthYear] || 0) + Number(exp.amount);

    return totals;
  }, {} as Record<string, number>);

  const lineChartData = {
    labels: Object.keys(monthlyTotals),
    datasets: [
      {
        label: "Monthly Spending",
        data: Object.values(monthlyTotals),
        tension: 0.3,
      },
    ],
  };

  const filteredExpenses = expenses.filter((exp) =>
  exp.title.toLowerCase().includes(searchTerm.toLowerCase())
);

  return (
    <div className="container">
      <h2>Expense Tracker</h2>

      <div className="totalBox">
  <h3>Total Expenses: ${totalExpenses.toFixed(2)}</h3>
</div>
      
      <h3>Spending by Category</h3>
      {expenses.length > 0 ? (
        <div className="chartBox">
  <Pie data={pieChartData} />
</div>
      ) : (
        <p>No expenses to display in chart.</p>
      )}

      <h3>Monthly Spending</h3>
      {expenses.length > 0 ? (
        <div className="chartBox">
  <Line data={lineChartData} />
</div>
      ) : (
        <p>No expenses to display in monthly chart.</p>
      )}

      <div className="formRow">
        <input
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <input
          type="number"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="Food">Food</option>
          <option value="Transport">Transport</option>
          <option value="Shopping">Shopping</option>
          <option value="Bills">Bills</option>
          <option value="Other">Other</option>
        </select>

        <button onClick={addExpense}>Add Expense</button>
      </div>

<h3>Search Expenses</h3>
<input
  type="text"
  placeholder="Search by title..."
  value={searchTerm}
  onChange={(e) => setSearchTerm(e.target.value)}
/>

      <ul>
        {filteredExpenses.map((exp) => (
          <li key={exp.id}>
            {exp.title} - ${Number(exp.amount).toFixed(2)} ({exp.category}){" "}
            <button onClick={() => deleteExpense(exp.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;