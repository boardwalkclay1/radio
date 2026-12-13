const navigation = {

    async init() {

        document
            .querySelectorAll(
                "[data-route]"
            )
            .forEach(button => {

                button.addEventListener(
                    "click",
                    event => {

                        const route =
                            event.currentTarget
                            .dataset
                            .route;

                        if (
                            !window.radio.routes[
                                route
                            ]
                        ) {

                            return;

                        }

                        window.location.href =
                            window.radio.routes[
                                route
                            ];

                    }
                );

            });

    }

};

export default navigation;
