.PHONY: be fe

be:
	$(MAKE) -C backend up

fe:
	$(MAKE) -C frontend up
