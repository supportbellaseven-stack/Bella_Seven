async function loadSubscribers() {

  try {

    const res =
      await fetch(
        "/api/newsletter/subscribers",
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
          },
        }
      );

    const subscribers =
      await res.json();

    // COUNT

    document.getElementById(
      "subscriberCount"
    ).innerText =
      subscribers.length;

    // TABLE

    const tableBody =
      document.getElementById(
        "subscriberTableBody"
      );

    tableBody.innerHTML = "";

    subscribers.forEach((sub) => {

      const row = `
        <tr>

          <td>${sub.email}</td>

          <td>
            ${new Date(
        sub.subscribedAt
      ).toLocaleString()}
          </td>

        </tr>
      `;

      tableBody.innerHTML += row;

    });

  } catch (err) {

    console.log(err);

  }

}

loadSubscribers();