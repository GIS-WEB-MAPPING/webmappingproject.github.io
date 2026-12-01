  const carto_api_key = 'cb1_4dob_1_eb95857fcdb8ab26ee79db28';
  const map = L.map('map').setView([29.8884, -97.9384], 7);
  L.tileLayer(
      'https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key=' + carto_api_key,
      {
          attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
          maxZoom: 20
      }
  ).addTo(map);


  const historicalPane = map.createPane('historicalPane');
  historicalPane.style.zIndex = 410;


  const currentPane = map.createPane('currentPane');
  currentPane.style.zIndex = 420;


  const locationsURL =
      'https://services9.arcgis.com/SfvtKAxCn62UWpRg/arcgis/rest/services/Buc_ee_s_Locations_WFL1/FeatureServer/0';
  const plannedURL =
      'https://services9.arcgis.com/SfvtKAxCn62UWpRg/arcgis/rest/services/Buc_ee_s_Locations_WFL1/FeatureServer/1';

  const historicalFilter = `
      Address = '899 Oyster Creek Dr'
      OR Address = '101 N Hwy 2004'
      OR Address = '801 N Brooks'
      OR Address = '4231 E. Hwy 332'
      OR Address = '2375 E Austin St'
      OR Address = '780 Hwy 35 N Byp'
      OR Address = '2299 E Mulberry St'
      OR Address = '931 Loop 274'
      OR Address = '2304 W Mulberry St'
      OR Address = '2541 S Main St'
      OR Address = '505 E Main St'
      OR Address = '10070 W IH 10'
  `;

  const historicalLayer = L.esri.featureLayer({
      url: locationsURL,
      where: historicalFilter,
      pane: 'historicalPane',

      pointToLayer: function(feature, latlng) {
          return L.circleMarker(latlng, {
              pane: 'historicalPane',
              radius: 7,
              fillColor: '#2166ac',
              color: '#ffffff',
              weight: 1,
              fillOpacity: 0.9
          });
        }
    });

    const currentLayer = L.esri.featureLayer({
        url: locationsURL,
        pane: 'currentPane',
        pointToLayer: function(feature, latlng) {
        return L.circleMarker(latlng, {
            pane: 'currentPane',
            radius: 7,
            fillColor: '#d73027',
            color: '#ffffff',
            weight: 1,
            fillOpacity: 0.9
        });
      }
    });

  const plannedLayer = L.esri.featureLayer({
      url: plannedURL,
      pane: 'currentPane',
      pointToLayer: function(feature, latlng) {
      return L.circleMarker(latlng, {
            pane: 'currentPane',
            radius: 7,
            fillColor: '#fdae61',
            color: '#ffffff',
            weight: 1,
            fillOpacity: 0.9
        });
    }
  });

  historicalLayer.addTo(map);
  currentLayer.addTo(map);
  plannedLayer.addTo(map);

  historicalLayer.on('load', function() {
    const slider = document.querySelector('#mapSwipe');
    if (slider) updateSlider(slider.value);
  });
  currentLayer.on('load', function() {
      const slider = document.querySelector('#mapSwipe');
      if (slider) updateSlider(slider.value);
  });
  plannedLayer.on('load', function() {
      const slider = document.querySelector('#mapSwipe');
      if (slider) updateSlider(slider.value);
  });
    const divider = L.DomUtil.create(
      'div',
      'swipe-divider'
  );
  map.getContainer().appendChild(divider);

    function updateSlider(position) {
      position = Math.max(0, Math.min(100, Number(position)));
      const mapRect = map.getContainer().getBoundingClientRect();
      const mapWidth = mapRect.width;
      const mapHeight = mapRect.height;
      if (mapWidth === 0 || mapHeight === 0) return;
      const dividerPosition = mapWidth * position / 100;
      const dividerX = mapRect.left + dividerPosition;
      const historicalSVG =
          historicalPane.querySelector('svg');
      const currentSVG =
          currentPane.querySelector('svg');
      if (historicalSVG) {
          const rect = historicalSVG.getBoundingClientRect();
          const top = mapRect.top - rect.top;
          const right = rect.right - dividerX;
          const bottom = rect.bottom - mapRect.bottom;
          const left = mapRect.left - rect.left;
          historicalSVG.style.clipPath =
              `inset(${top}px ${right}px ${bottom}px ${left}px)`;
      }

      if (currentSVG) {
          const rect = currentSVG.getBoundingClientRect();
          const top = mapRect.top - rect.top;
          const right = rect.right - mapRect.right;
          const bottom = rect.bottom - mapRect.bottom;
          const left = dividerX - rect.left;
          currentSVG.style.clipPath =
              `inset(${top}px ${right}px ${bottom}px ${left}px)`;
      }

      divider.style.left = dividerPosition + 'px';
  }

  const SwipeControl = L.Control.extend({
      options: {
          position: 'bottomleft'
      },
      onAdd: function(map) {
          const container = L.DomUtil.create(
              'div',
              'swipe-control'
          );
          container.innerHTML = `
              <label for="mapSwipe">
                  Compare Buc-ee's Growth
              </label>
              <input
                  type="range"
                  id="mapSwipe"
                  min="0"
                  max="100"
                  value="50"
                  step="1"
              >
              <div class="slider-labels">
                  <span>2006</span>
                  <span>Current</span>
              </div>
          `;
          L.DomEvent.disableClickPropagation(container);
          L.DomEvent.disableScrollPropagation(container);
          const slider = container.querySelector('#mapSwipe');
          slider.addEventListener('input', function() {
              updateSlider(this.value);
          });
          return container;
      }
  });

  map.addControl(new SwipeControl());

  map.on('move zoom resize', function() {
      const slider = document.querySelector('#mapSwipe');
      if (slider) {
          updateSlider(slider.value);
      }
  });

  updateSlider(50);

    // traffic code

  map.whenReady(function() {
    map.invalidateSize();
    updateSlider(50);
  });

  window.addEventListener("resize", function() {
    map.invalidateSize();
    updateSlider(
        document.querySelector("#mapSwipe").value
    );
  });

    const trafficURL =
      "https://services.arcgis.com/KTcxiTD9dsQw4r7Z/ArcGIS/rest/services/TxDOT_AADT/FeatureServer/0";
    let selectedBucees = null;
    let selectedMarker = null;

    const trafficResultsLayer = L.geoJSON(null, {
        style: function(feature) {
            return {
                color: "#e67e22",
                weight: 4,
                opacity: 0.9
            };
        },
        onEachFeature: function(feature, layer) {
            const properties = feature.properties || {};
            const traffic = Number(properties.AADT_CUR);
            layer.bindPopup(`
                <b>Traffic Analysis</b><br>
                Road: ${properties.RTE_NM || "Unknown"}<br>
                Average Daily Traffic:
                ${Number.isFinite(traffic)
                    ? traffic.toLocaleString()
                    : "Unavailable"}
                vehicles/day<br>
                Data Year: ${properties.EXT_DATE || "Unknown"}
            `);
        }
    }).addTo(map);

    currentLayer.on("click", function(e) {
        selectedBucees = e.latlng;
        if (selectedMarker) {
            map.removeLayer(selectedMarker);
        }
        selectedMarker = L.circleMarker(e.latlng, {
            radius: 12,
            color: "#000000",
            weight: 2,
            fillColor: "#ffff00",
            fillOpacity: 0.8
        }).addTo(map);
        document.getElementById("printResults").innerHTML =
            "Location selected!<br>" +
            "Choose your traffic criteria and click Do Query.";
    });

    const attributeName = document.getElementById("attSelect");
    const expressionSign = document.getElementById("signSelect");
    const value = document.getElementById("valSelect");
    const radius = document.getElementById("radiusSelect");
    const resultsText = document.getElementById("printResults");

    async function doQuery() {
        trafficResultsLayer.clearLayers();
        if (!selectedBucees) {
            resultsText.textContent =
                "Please select a Buc-ee's location first.";
            return;
        }
        const field = attributeName.value;
        const operator = expressionSign.value;
        const trafficValue = Number(value.value);
        const radiusMeters = Number(radius.value);
        if (
            field !== "AADT_CUR" ||
            ![">", "<", "="].includes(operator) ||
            !Number.isFinite(trafficValue)
        ) {
            resultsText.textContent = "Invalid query parameters.";
            return;
        }
        const params = new URLSearchParams({
            where: `${field} ${operator} ${trafficValue}`,
            geometry: JSON.stringify({
                x: selectedBucees.lng,
                y: selectedBucees.lat
            }),
            geometryType: "esriGeometryPoint",
            inSR: "4326",
            spatialRel: "esriSpatialRelIntersects",
            distance: String(radiusMeters),
            units: "esriSRUnit_Meter",
            outFields: "OBJECTID,RTE_NM,AADT_CUR,EXT_DATE",
            returnGeometry: "true",
            outSR: "4326",
            f: "geojson"
        });
        const queryURL =
            trafficURL + "/query?" + params.toString();
        resultsText.textContent =
            "Searching TxDOT traffic data...";
        try {
            const response = await fetch(queryURL);
            if (!response.ok) {
                throw new Error(
                    "HTTP error: " + response.status
                );
            }
            const data = await response.json();
            getResults(data);
        } catch (error) {
            promiseRejected(error);
        }
    }

    function getResults(response) {
        if (response.error) {
            throw new Error(
                response.error.message
            );
        }
        const features = response.features || [];
        trafficResultsLayer.clearLayers();
        if (features.length === 0) {
            resultsText.textContent =
                "No traffic segments found. Try increasing the search radius or lowering the traffic threshold.";
            return;
        }
        trafficResultsLayer.addData(response);
        const count = features.length;
        const bounds = trafficResultsLayer.getBounds();
        if (bounds.isValid()) {
            map.fitBounds(bounds, {
                padding: [40, 40],
                maxZoom: 14
            });
        }
        resultsText.innerHTML =
            "<b>" + count + " results found!</b><br>" +
            "Traffic threshold: " +
            Number(value.value).toLocaleString() +
            " vehicles/day.";
    }

    function promiseRejected(error) {
        console.error("Traffic query failed:", error);
        resultsText.textContent =
            "Query failed: " + error.message;
    }

    document.getElementById("doBtn")
        .addEventListener("click", doQuery);


        document.getElementById("doBtn")
        .addEventListener("click", doQuery);


    // user location function

    document.getElementById("allow-location").addEventListener("click", function() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                function(position) {
                    var latitude = position.coords.latitude;
                    var longitude = position.coords.longitude;

                    var userMarker = L.marker([latitude, longitude]).addTo(map);

                    userMarker.bindPopup("You are here!").openPopup();

                    map.setView([latitude, longitude], 12);

                    document.getElementById("location-popup").style.display = "none";
                },
                function(error) {
                    alert("Unable to access your location. You can continue without it.");
                    document.getElementById("location-popup").style.display = "none";
                }
            );
        } else {
            alert("Geolocation is not supported by your browser.");
            document.getElementById("location-popup").style.display = "none";
        }
    });

    document.getElementById("skip-location").addEventListener("click", function() {
        document.getElementById("location-popup").style.display = "none";
    });
